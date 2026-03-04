import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

const NODE_COUNT = 300;
const RADIUS = 3.5;
const CONNECTION_DISTANCE = 1.2;

interface NetworkGraphProps {
    density: number; // 10–100 (percentage)
    scanning: boolean;
}

export function NetworkGraph({ density, scanning }: NetworkGraphProps) {
    const groupRef = useRef<THREE.Group>(null);
    const nodesRef = useRef<THREE.InstancedMesh>(null);
    const linesRef = useRef<THREE.LineSegments>(null);
    const [hovered, setHovered] = useState(false);
    const [clicked, setClicked] = useState(false);

    // Determine active nodes based on density slider
    const activeNodes = Math.floor(NODE_COUNT * (density / 100));

    // Pre-compute node positions and connections
    const { positions, velocities, connections } = useMemo(() => {
        const positions = new Float32Array(NODE_COUNT * 3);
        const velocities = new Float32Array(NODE_COUNT * 3);
        const posVecs: THREE.Vector3[] = [];

        // Distribute nodes randomly within a sphere
        for (let i = 0; i < NODE_COUNT; i++) {
            const u = Math.random();
            const v = Math.random();
            const theta = u * 2.0 * Math.PI;
            const phi = Math.acos(2.0 * v - 1.0);
            const r = RADIUS * Math.cbrt(Math.random()); // cubic root for even distribution

            const x = r * Math.sin(phi) * Math.cos(theta);
            const y = r * Math.sin(phi) * Math.sin(theta);
            const z = r * Math.cos(phi);

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            posVecs.push(new THREE.Vector3(x, y, z));

            // Random drift velocities
            velocities[i * 3] = (Math.random() - 0.5) * 0.02;
            velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
            velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
        }

        // Pre-calculate connections (edges)
        const connections: number[] = [];
        for (let i = 0; i < NODE_COUNT; i++) {
            for (let j = i + 1; j < NODE_COUNT; j++) {
                if (posVecs[i].distanceTo(posVecs[j]) < CONNECTION_DISTANCE) {
                    connections.push(i, j);
                }
            }
        }

        return { positions, velocities, connections, posVecs };
    }, []);

    const dummy = useMemo(() => new THREE.Object3D(), []);
    const color = useMemo(() => new THREE.Color(), []);
    const zeroMatrix = useMemo(() => {
        const m = new THREE.Matrix4();
        m.makeScale(0, 0, 0);
        return m;
    }, []);

    // Line geometry buffers
    const linePositions = useMemo(() => new Float32Array(connections.length * 3), [connections]);
    const lineColors = useMemo(() => new Float32Array(connections.length * 3), [connections]);

    useFrame(({ clock }) => {
        if (!nodesRef.current || !linesRef.current) return;
        const t = clock.getElapsedTime();

        // Rotate entire graph
        if (groupRef.current) {
            groupRef.current.rotation.y = t * 0.1;
            groupRef.current.rotation.z = Math.sin(t * 0.05) * 0.05;
        }

        const hoverFactor = hovered ? 1.2 : 1;
        const clickPulse = clicked ? Math.sin(t * 10) * 0.2 + 1 : 1;
        const scanPulse = scanning ? Math.sin(t * 5) * 0.15 + 1.1 : 1;

        // Update nodes
        for (let i = 0; i < NODE_COUNT; i++) {
            if (i >= activeNodes) {
                nodesRef.current.setMatrixAt(i, zeroMatrix);
                continue;
            }

            // Apply drift
            positions[i * 3] += velocities[i * 3];
            positions[i * 3 + 1] += velocities[i * 3 + 1];
            positions[i * 3 + 2] += velocities[i * 3 + 2];

            const px = positions[i * 3];
            const py = positions[i * 3 + 1];
            const pz = positions[i * 3 + 2];

            // Keep within sphere bounding limits
            const distSq = px * px + py * py + pz * pz;
            if (distSq > RADIUS * RADIUS) {
                velocities[i * 3] *= -1;
                velocities[i * 3 + 1] *= -1;
                velocities[i * 3 + 2] *= -1;
            }

            const distort = hovered ? Math.sin(t * 2 + i) * 0.2 : 0;

            dummy.position.set(
                (px + distort) * clickPulse * scanPulse,
                (py + distort * 0.5) * clickPulse * scanPulse,
                (pz + distort) * clickPulse * scanPulse
            );

            // Node size pulsing
            const scale = (0.04 + Math.sin(t * 2 + i) * 0.01) * hoverFactor * (scanning ? 1.2 : 1);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            nodesRef.current.setMatrixAt(i, dummy.matrix);

            // Node color
            if (scanning) {
                color.setHSL(0.3 + Math.sin(t * 4 + i * 0.1) * 0.1, 1, 0.6 + Math.sin(t * 5 + i * 0.2) * 0.2); // Greenish scan pulse
            } else {
                color.setHSL(0.55 + Math.sin(t * 0.5 + px * 0.5) * 0.05, 1, 0.5 + Math.sin(t * 2 + i) * 0.2); // Cyan base
            }
            nodesRef.current.setColorAt(i, color);
        }

        nodesRef.current.instanceMatrix.needsUpdate = true;
        if (nodesRef.current.instanceColor) nodesRef.current.instanceColor.needsUpdate = true;

        // Update lines (edges)
        let lineIdx = 0;
        let validConnections = 0;

        for (let i = 0; i < connections.length; i += 2) {
            const idxA = connections[i];
            const idxB = connections[i + 1];

            // Only draw line if both nodes are "active" based on density
            if (idxA < activeNodes && idxB < activeNodes) {
                const ax = positions[idxA * 3];
                const ay = positions[idxA * 3 + 1];
                const az = positions[idxA * 3 + 2];

                const bx = positions[idxB * 3];
                const by = positions[idxB * 3 + 1];
                const bz = positions[idxB * 3 + 2];

                // Recalculate distance to break lines that drift too far apart
                const distSq = (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2;

                if (distSq < CONNECTION_DISTANCE * CONNECTION_DISTANCE) {
                    // Pulse data traveling along lines
                    const dataFlow = Math.sin(t * 3 - distSq * 2) * 0.5 + 0.5;
                    const alpha = (1.0 - (Math.sqrt(distSq) / CONNECTION_DISTANCE)) * dataFlow * (scanning ? 1.5 : 1);

                    linePositions[lineIdx * 3] = ax * clickPulse * scanPulse;
                    linePositions[lineIdx * 3 + 1] = ay * clickPulse * scanPulse;
                    linePositions[lineIdx * 3 + 2] = az * clickPulse * scanPulse;

                    linePositions[(lineIdx + 1) * 3] = bx * clickPulse * scanPulse;
                    linePositions[(lineIdx + 1) * 3 + 1] = by * clickPulse * scanPulse;
                    linePositions[(lineIdx + 1) * 3 + 2] = bz * clickPulse * scanPulse;

                    // Cyan line colors with flowing brightness
                    const r = 0.0, g = 0.8 * alpha, b = 1.0 * alpha;

                    lineColors[lineIdx * 3] = r;
                    lineColors[lineIdx * 3 + 1] = g;
                    lineColors[lineIdx * 3 + 2] = b;

                    lineColors[(lineIdx + 1) * 3] = r;
                    lineColors[(lineIdx + 1) * 3 + 1] = g;
                    lineColors[(lineIdx + 1) * 3 + 2] = b;

                    lineIdx += 2;
                    validConnections++;
                }
            }
        }

        // Update BufferGeometry attributes
        linesRef.current.geometry.setDrawRange(0, validConnections * 2);
        linesRef.current.geometry.attributes.position.needsUpdate = true;
        linesRef.current.geometry.attributes.color.needsUpdate = true;
    });

    const handleClick = (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        setClicked(true);
        setTimeout(() => setClicked(false), 500);
    };

    return (
        <group ref={groupRef}>
            {/* Invisible interaction sphere */}
            <mesh
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                onClick={handleClick}
                visible={false}
            >
                <sphereGeometry args={[RADIUS * 1.1, 16, 16]} />
                <meshBasicMaterial />
            </mesh>

            {/* Nodes */}
            <instancedMesh ref={nodesRef} args={[undefined, undefined, NODE_COUNT]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial toneMapped={false} />
            </instancedMesh>

            {/* Edges */}
            <lineSegments ref={linesRef}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        args={[linePositions, 3]}
                    />
                    <bufferAttribute
                        attach="attributes-color"
                        args={[lineColors, 3]}
                    />
                </bufferGeometry>
                <lineBasicMaterial
                    vertexColors
                    transparent
                    opacity={0.6}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </lineSegments>

            {/* Deep network core glow */}
            <mesh>
                <sphereGeometry args={[RADIUS * 0.4, 32, 32]} />
                <meshBasicMaterial color="#00f3ff" transparent opacity={0.05} blending={THREE.AdditiveBlending} />
            </mesh>
        </group>
    );
}

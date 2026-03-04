import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

const MAX_PARTICLES = 2048;
const SPHERE_RADIUS = 2.5;

interface VolumetricDataProps {
    density: number;    // 10–100 (percentage)
    scanning: boolean;
}

export function VolumetricData({ density, scanning }: VolumetricDataProps) {
    const groupRef = useRef<THREE.Group>(null);
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const [hovered, setHovered] = useState(false);
    const [clicked, setClicked] = useState(false);

    const activeParticles = Math.floor(MAX_PARTICLES * (density / 100));

    // Pre-compute base positions on/inside a sphere
    const { positions, offsets } = useMemo(() => {
        const positions = new Float32Array(MAX_PARTICLES * 3);
        const offsets = new Float32Array(MAX_PARTICLES);

        for (let i = 0; i < MAX_PARTICLES; i++) {
            const phi = Math.acos(1 - (2 * (i + 0.5)) / MAX_PARTICLES);
            const theta = Math.PI * (1 + Math.sqrt(5)) * i;
            const r = SPHERE_RADIUS * (0.4 + 0.6 * Math.random());

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
            offsets[i] = Math.random() * Math.PI * 2;
        }

        return { positions, offsets };
    }, []);

    const dummy = useMemo(() => new THREE.Object3D(), []);
    const color = useMemo(() => new THREE.Color(), []);
    const zeroMatrix = useMemo(() => {
        const m = new THREE.Matrix4();
        m.makeScale(0, 0, 0);
        return m;
    }, []);

    useFrame(({ clock }) => {
        if (!meshRef.current) return;
        const t = clock.getElapsedTime();

        // Slow overall rotation
        if (groupRef.current) {
            groupRef.current.rotation.y = t * 0.15;
            groupRef.current.rotation.x = Math.sin(t * 0.1) * 0.1;
        }

        const hoverFactor = hovered ? 1.15 : 1;
        const clickPulse = clicked ? Math.sin(t * 8) * 0.3 + 1 : 1;
        const scanPulse = scanning ? Math.sin(t * 4) * 0.2 + 1.1 : 1;

        for (let i = 0; i < MAX_PARTICLES; i++) {
            // Hide particles above the active count
            if (i >= activeParticles) {
                meshRef.current.setMatrixAt(i, zeroMatrix);
                continue;
            }

            const bx = positions[i * 3];
            const by = positions[i * 3 + 1];
            const bz = positions[i * 3 + 2];
            const offset = offsets[i];

            // Floating motion + hover distortion
            const noiseX = Math.sin(t * 0.8 + offset) * 0.08 * hoverFactor;
            const noiseY = Math.cos(t * 0.6 + offset * 1.3) * 0.08 * hoverFactor;
            const noiseZ = Math.sin(t * 0.7 + offset * 0.7) * 0.08 * hoverFactor;

            const distort = hovered ? Math.sin(t * 3 + offset) * 0.15 : 0;
            const scanDistort = scanning ? Math.sin(t * 6 + offset * 2) * 0.1 : 0;

            dummy.position.set(
                (bx + noiseX + distort + scanDistort) * clickPulse * scanPulse,
                (by + noiseY) * clickPulse * scanPulse,
                (bz + noiseZ + distort + scanDistort) * clickPulse * scanPulse
            );

            // Size variation
            const baseScale = 0.02 + Math.sin(t + offset) * 0.01;
            const scale = baseScale * (hovered ? 1.4 : 1) * (scanning ? 1.3 : 1);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);

            // Color gradient
            const normalizedY = (by + SPHERE_RADIUS) / (SPHERE_RADIUS * 2);
            if (scanning) {
                // Emerald/cyan pulse during scan
                color.setHSL(0.45 + Math.sin(t * 2 + offset) * 0.15, 1, 0.55 + Math.sin(t * 3 + offset) * 0.2);
            } else {
                color.setHSL(0.52 + normalizedY * 0.1, 1, 0.5 + Math.sin(t + offset) * 0.2);
            }
            meshRef.current.setColorAt(i, color);
        }

        meshRef.current.instanceMatrix.needsUpdate = true;
        if (meshRef.current.instanceColor)
            meshRef.current.instanceColor.needsUpdate = true;
    });

    const handleClick = (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        setClicked(true);
        setTimeout(() => setClicked(false), 600);
    };

    return (
        <group ref={groupRef}>
            {/* Invisible sphere for hover/click detection */}
            <mesh
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                onClick={handleClick}
                visible={false}
            >
                <sphereGeometry args={[SPHERE_RADIUS * 1.2, 16, 16]} />
                <meshBasicMaterial />
            </mesh>

            {/* Instanced particle mesh */}
            <instancedMesh
                ref={meshRef}
                args={[undefined, undefined, MAX_PARTICLES]}
            >
                <sphereGeometry args={[1, 6, 6]} />
                <meshBasicMaterial toneMapped={false} />
            </instancedMesh>

            {/* Inner glow core */}
            <mesh>
                <sphereGeometry args={[0.5, 32, 32]} />
                <meshBasicMaterial
                    color="#00f3ff"
                    transparent
                    opacity={0.08}
                />
            </mesh>

            {/* Outer glow shell */}
            <mesh>
                <sphereGeometry args={[SPHERE_RADIUS * 0.6, 32, 32]} />
                <meshBasicMaterial
                    color="#0066ff"
                    transparent
                    opacity={0.03}
                    side={THREE.BackSide}
                />
            </mesh>
        </group>
    );
}

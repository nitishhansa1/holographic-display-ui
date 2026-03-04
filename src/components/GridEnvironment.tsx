import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function GridEnvironment() {
    const gridRef = useRef<THREE.Group>(null);
    const linesRef = useRef<THREE.LineSegments>(null);

    // Create the grid geometry
    const gridGeometry = useMemo(() => {
        const size = 40;
        const divisions = 40;
        const points: number[] = [];

        const step = size / divisions;
        const halfSize = size / 2;

        for (let i = 0; i <= divisions; i++) {
            const pos = -halfSize + i * step;
            // X lines
            points.push(-halfSize, 0, pos, halfSize, 0, pos);
            // Z lines
            points.push(pos, 0, -halfSize, pos, 0, halfSize);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(points, 3)
        );
        return geometry;
    }, []);

    // Animated lines (scanning effect)
    const scanLineGeo = useMemo(() => {
        const points = [
            new THREE.Vector3(-20, 0.01, 0),
            new THREE.Vector3(20, 0.01, 0),
        ];
        return new THREE.BufferGeometry().setFromPoints(points);
    }, []);

    useFrame(({ clock }) => {
        if (linesRef.current) {
            const t = clock.getElapsedTime();
            linesRef.current.position.z = Math.sin(t * 0.5) * 15;
        }
    });

    return (
        <group ref={gridRef} position={[0, -3, 0]}>
            {/* Main grid */}
            <lineSegments geometry={gridGeometry}>
                <lineBasicMaterial
                    color="#00f3ff"
                    transparent
                    opacity={0.06}
                />
            </lineSegments>

            {/* Scanning line */}
            <lineSegments ref={linesRef} geometry={scanLineGeo}>
                <lineBasicMaterial
                    color="#00f3ff"
                    transparent
                    opacity={0.3}
                />
            </lineSegments>

            {/* Glowing center plane */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                <planeGeometry args={[40, 40]} />
                <meshBasicMaterial
                    color="#00f3ff"
                    transparent
                    opacity={0.015}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* Fog-like depth planes */}
            <fog attach="fog" args={['#050510', 10, 50]} />
        </group>
    );
}

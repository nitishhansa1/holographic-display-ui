import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

const MAX_PARTICLES = 4000;
const SPHERE_RADIUS = 3.0;

interface VolumetricDataProps {
    density: number;    // 10–100 (percentage)
    scanning: boolean;
}

export function VolumetricData({ density, scanning }: VolumetricDataProps) {
    const groupRef = useRef<THREE.Group>(null);
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const materialRef = useRef<THREE.MeshBasicMaterial>(null);
    
    const [hovered, setHovered] = useState(false);
    const [clicked, setClicked] = useState(false);
    
    const activeParticles = Math.floor(MAX_PARTICLES * (density / 100));

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector3(0, 0, 0) },
        uHover: { value: 0 },
        uClick: { value: 0 },
        uScan: { value: 0 },
        uActiveLimit: { value: activeParticles }
    }), []);

    useEffect(() => {
        uniforms.uActiveLimit.value = activeParticles;
    }, [activeParticles, uniforms]);

    useEffect(() => {
        uniforms.uScan.value = scanning ? 1 : 0;
    }, [scanning, uniforms]);

    // Pre-compute instance data
    const { offsets, indices, basePositions } = useMemo(() => {
        const offsets = new Float32Array(MAX_PARTICLES);
        const indices = new Float32Array(MAX_PARTICLES);
        const basePositions = new Float32Array(MAX_PARTICLES * 3);

        for (let i = 0; i < MAX_PARTICLES; i++) {
            const phi = Math.acos(1 - (2 * (i + 0.5)) / MAX_PARTICLES);
            const theta = Math.PI * (1 + Math.sqrt(5)) * i;
            const r = SPHERE_RADIUS * (0.4 + 0.6 * Math.random());

            basePositions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
            basePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            basePositions[i * 3 + 2] = r * Math.cos(phi);

            offsets[i] = Math.random() * Math.PI * 2;
            indices[i] = i;
        }

        return { offsets, indices, basePositions };
    }, []);

    // Initialize instance matrices once the mesh is mounted
    const initialized = useRef(false);

    useFrame(({ clock }) => {
        const t = clock.getElapsedTime();

        // One-time init: set instance matrices from basePositions
        if (!initialized.current && meshRef.current) {
            const dummy = new THREE.Object3D();
            for (let i = 0; i < MAX_PARTICLES; i++) {
                dummy.position.set(
                    basePositions[i * 3],
                    basePositions[i * 3 + 1],
                    basePositions[i * 3 + 2]
                );
                dummy.scale.setScalar(0.03);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            }
            meshRef.current.instanceMatrix.needsUpdate = true;
            initialized.current = true;
        }
        
        if (groupRef.current) {
            groupRef.current.rotation.y = t * 0.15;
            groupRef.current.rotation.x = Math.sin(t * 0.1) * 0.1;
        }

        uniforms.uTime.value = t;
        
        // Smooth transitions
        uniforms.uHover.value = THREE.MathUtils.lerp(uniforms.uHover.value, hovered ? 1 : 0, 0.1);
        uniforms.uClick.value = THREE.MathUtils.lerp(uniforms.uClick.value, clicked ? 1 : 0, 0.1);
    });

    const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
        if (groupRef.current) {
            const localPos = groupRef.current.worldToLocal(e.point.clone());
            uniforms.uMouse.value.lerp(localPos, 0.2);
        }
    };

    const handleClick = (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        setClicked(true);
        setTimeout(() => setClicked(false), 600);
    };

    const setupMaterial = (shader: THREE.Shader) => {
        shader.uniforms.uTime = uniforms.uTime;
        shader.uniforms.uMouse = uniforms.uMouse;
        shader.uniforms.uHover = uniforms.uHover;
        shader.uniforms.uClick = uniforms.uClick;
        shader.uniforms.uScan = uniforms.uScan;
        shader.uniforms.uActiveLimit = uniforms.uActiveLimit;

        shader.vertexShader = `
            uniform float uTime;
            uniform vec3 uMouse;
            uniform float uHover;
            uniform float uClick;
            uniform float uScan;
            uniform float uActiveLimit;
            
            attribute float aOffset;
            attribute float aIndex;
            
            varying vec2 vUv;
            varying float vActive;
            varying float vScanDistort;
            varying float vNormalizedY;
            varying float vOffset;
            
            ${shader.vertexShader}
        `.replace(
            `#include <begin_vertex>`,
            `
            #include <begin_vertex>
            
            vActive = aIndex < uActiveLimit ? 1.0 : 0.0;
            vOffset = aOffset;
            
            // Reconstruct local base position from instanceMatrix
            vec3 basePos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            vNormalizedY = (basePos.y + 3.0) / 6.0;

            // GPU Animation logic
            float clickPulse = uClick > 0.0 ? sin(uTime * 8.0) * 0.3 * uClick + 1.0 : 1.0;
            float scanPulse = uScan > 0.0 ? sin(uTime * 4.0) * 0.2 + 1.1 : 1.0;
            
            float noiseX = sin(uTime * 0.8 + aOffset) * 0.08;
            float noiseY = cos(uTime * 0.6 + aOffset * 1.3) * 0.08;
            float noiseZ = sin(uTime * 0.7 + aOffset * 0.7) * 0.08;
            
            float distort = uHover * sin(uTime * 3.0 + aOffset) * 0.15;
            vScanDistort = uScan > 0.0 ? sin(uTime * 6.0 + aOffset * 2.0) * 0.1 : 0.0;
            
            // --- PHYSICS INTERACTION ---
            vec3 toMouse = basePos - uMouse;
            float distToMouse = length(toMouse);
            vec3 repulsion = vec3(0.0);
            
            if (uHover > 0.0 && distToMouse < 2.5) {
                float force = (2.5 - distToMouse) * 0.4 * uHover;
                repulsion = normalize(toMouse) * force;
            }
            // ---------------------------

            vec3 animatedPos = basePos + vec3(noiseX, noiseY, noiseZ) + distort + vScanDistort + repulsion;
            animatedPos *= clickPulse * scanPulse;
            
            float baseScale = 1.0 + sin(uTime + aOffset) * 0.4;
            float currentScale = baseScale * (1.0 + uHover * 0.4) * (1.0 + uScan * 0.3) * vActive;
            
            transformed *= currentScale;
            transformed = (instanceMatrix * vec4(transformed, 0.0)).xyz + animatedPos;
            `
        ).replace(
            `#include <project_vertex>`,
            `
            vec4 mvPosition = vec4( transformed, 1.0 );
            mvPosition = modelViewMatrix * mvPosition;
            gl_Position = projectionMatrix * mvPosition;
            `
        );

        shader.fragmentShader = `
            uniform float uTime;
            uniform float uScan;
            
            varying float vActive;
            varying float vScanDistort;
            varying float vNormalizedY;
            varying float vOffset;
            
            vec3 hsl2rgb(vec3 c) {
                vec3 rgb = clamp(abs(mod(c.x*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0);
                return c.z + c.y * (rgb-0.5)*(1.0-abs(2.0*c.z-1.0));
            }

            ${shader.fragmentShader}
        `.replace(
            `#include <color_fragment>`,
            `
            #include <color_fragment>
            
            if (vActive < 0.5) discard;
            
            vec3 customColor;
            if (uScan > 0.5) {
                customColor = hsl2rgb(vec3(0.45 + sin(uTime * 2.0 + vOffset) * 0.15, 1.0, 0.55 + sin(uTime * 3.0 + vOffset) * 0.2));
            } else {
                customColor = hsl2rgb(vec3(0.52 + vNormalizedY * 0.1, 1.0, 0.5 + sin(uTime + vOffset) * 0.2));
            }
            
            diffuseColor = vec4(customColor, 1.0);
            `
        );
    };

    return (
        <group ref={groupRef}>
            <mesh
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                onPointerMove={handlePointerMove}
                onClick={handleClick}
                visible={false}
            >
                <sphereGeometry args={[SPHERE_RADIUS * 1.5, 32, 32]} />
                <meshBasicMaterial side={THREE.DoubleSide} />
            </mesh>

            <instancedMesh
                ref={meshRef}
                args={[undefined, undefined, MAX_PARTICLES]}
                frustumCulled={false}
            >
                <sphereGeometry args={[1, 6, 6]}>
                    <instancedBufferAttribute attach="attributes-aOffset" args={[offsets, 1]} />
                    <instancedBufferAttribute attach="attributes-aIndex" args={[indices, 1]} />
                </sphereGeometry>
                <meshBasicMaterial 
                    ref={materialRef}
                    toneMapped={false}
                    onBeforeCompile={setupMaterial}
                />
            </instancedMesh>

            <mesh>
                <sphereGeometry args={[0.5, 32, 32]} />
                <meshBasicMaterial color="#00f3ff" transparent opacity={0.08} />
            </mesh>

            <mesh>
                <sphereGeometry args={[SPHERE_RADIUS * 0.6, 32, 32]} />
                <meshBasicMaterial color="#0066ff" transparent opacity={0.03} side={THREE.BackSide} />
            </mesh>
        </group>
    );
}

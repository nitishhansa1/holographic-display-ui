import { Canvas } from '@react-three/fiber';
import { OrbitControls, AdaptiveDpr, AdaptiveEvents } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { GridEnvironment } from './GridEnvironment';
import { VolumetricData } from './VolumetricData';
import { NetworkGraph } from './NetworkGraph';
import { PerformanceMonitor } from './PerformanceMonitor';
import { useHologram } from '../context/HologramContext';

export function HologramScene() {
    const { autoRotate, particleDensity, scanning, visualizationMode } = useHologram();


    return (
        <Canvas
            camera={{ position: [0, 2, 8], fov: 55 }}
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
            }}
            gl={{ antialias: true, alpha: true }}
            dpr={[1, 2]}
        >
            {/* Real performance measurement */}
            <PerformanceMonitor />

            {/* Performance */}
            <AdaptiveDpr pixelated />
            <AdaptiveEvents />

            {/* Lighting */}
            <ambientLight intensity={0.15} color="#0066ff" />
            <directionalLight
                position={[5, 8, 5]}
                intensity={0.3}
                color="#00f3ff"
            />
            <pointLight position={[0, 0, 0]} intensity={0.5} color="#00f3ff" distance={10} />

            {/* Fog */}
            <fog attach="fog" args={['#050510', 10, 45]} />

            {/* Scene objects */}
            <GridEnvironment />
            {visualizationMode === 'core' && (
                <VolumetricData density={particleDensity} scanning={scanning} />
            )}
            {visualizationMode === 'network' && (
                <NetworkGraph density={particleDensity} scanning={scanning} />
            )}

            {/* Controls */}
            <OrbitControls
                enablePan={false}
                enableDamping
                dampingFactor={0.05}
                minDistance={4}
                maxDistance={15}
                maxPolarAngle={Math.PI / 1.8}
                minPolarAngle={Math.PI / 6}
                autoRotate={autoRotate}
                autoRotateSpeed={0.3}
            />

            {/* Post-processing */}
            <EffectComposer>
                <Bloom
                    intensity={1.5}
                    luminanceThreshold={0.1}
                    luminanceSmoothing={0.9}
                    mipmapBlur
                />
            </EffectComposer>
        </Canvas>
    );
}

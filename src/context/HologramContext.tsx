import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';

export interface RealMetrics {
    fps: number;
    frameTimeMs: number;
    gpuPercent: number;
    drawCalls: number;
    triangles: number;
    health: number;
}

interface HologramState {
    autoRotate: boolean;
    setAutoRotate: (v: boolean) => void;
    particleDensity: number;
    setParticleDensity: (v: number) => void;
    scanning: boolean;
    setScanning: (v: boolean) => void;
    realMetrics: RealMetrics;
    setRealMetrics: (m: RealMetrics) => void;
    visualizationMode: 'core' | 'network';
    setVisualizationMode: (v: 'core' | 'network') => void;
}

const HologramContext = createContext<HologramState | null>(null);

export function HologramProvider({ children }: { children: ReactNode }) {
    const [autoRotate, setAutoRotate] = useState(true);
    const [particleDensity, setParticleDensity] = useState(75);
    const [scanning, setScanning] = useState(false);
    const [visualizationMode, setVisualizationMode] = useState<'core' | 'network'>('core');
    const [realMetrics, setRealMetricsState] = useState<RealMetrics>({
        fps: 0,
        frameTimeMs: 0,
        gpuPercent: 0,
        drawCalls: 0,
        triangles: 0,
        health: 100,
    });

    const setRealMetrics = useCallback((m: RealMetrics) => {
        setRealMetricsState(m);
    }, []);

    return (
        <HologramContext.Provider
            value={{
                autoRotate,
                setAutoRotate,
                particleDensity,
                setParticleDensity,
                scanning,
                setScanning,
                realMetrics,
                setRealMetrics,
                visualizationMode,
                setVisualizationMode,
            }}
        >
            {children}
        </HologramContext.Provider>
    );
}

export function useHologram() {
    const ctx = useContext(HologramContext);
    if (!ctx) throw new Error('useHologram must be used within HologramProvider');
    return ctx;
}

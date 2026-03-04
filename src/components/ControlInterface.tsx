import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassPanel } from './ui/GlassPanel';
import {
    Activity,
    Cpu,
    BarChart3,
    Zap,
    Layers,
    RotateCcw,
    Eye,
    Radio,
    ChevronRight,
    Database,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useHologram } from '../context/HologramContext';

// ─── Real-Time Metric (Updates Instantly, NO Smoothing) ───

function RealTimeMetric({
    label,
    value,
    unit,
    icon: Icon,
    color = 'var(--cyan)',
}: {
    label: string;
    value: number;
    unit: string;
    icon: LucideIcon;
    color?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
            }}
        >
            <div
                style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: `${color}11`,
                    border: `1px solid ${color}33`,
                    flexShrink: 0,
                }}
            >
                <Icon size={16} color={color} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div
                    style={{
                        fontSize: '0.7rem',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        color: 'var(--text-secondary)',
                        marginBottom: 2,
                    }}
                >
                    {label}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color }}>
                    {value}
                    <span style={{ fontSize: '0.7rem', marginLeft: 2, opacity: 0.7 }}>
                        {unit}
                    </span>
                </div>
            </div>
        </motion.div>
    );
}

// ─── Pulsing status dot ───

function StatusDot({
    status,
    label,
}: {
    status: 'online' | 'processing' | 'idle';
    label: string;
}) {
    const colors: Record<string, string> = {
        online: 'var(--emerald)',
        processing: 'var(--cyan)',
        idle: 'var(--text-secondary)',
    };
    const c = colors[status];
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: c,
                    boxShadow: `0 0 6px ${c}`,
                    flexShrink: 0,
                }}
            />
            <span
                style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                }}
            >
                {label}
            </span>
        </div>
    );
}

// ─── Animated progress bar ───

function HoloProgressBar({
    progress,
    color = 'var(--cyan)',
}: {
    progress: number;
    color?: string;
}) {
    return (
        <div
            style={{
                height: 3,
                borderRadius: 2,
                background: 'rgba(255,255,255,0.05)',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
            }}
        >
            <motion.div
                animate={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
                transition={{ duration: 0.3, ease: 'linear' }}
                style={{
                    height: '100%',
                    borderRadius: 2,
                    background: `lineargradient(90deg, ${color}, transparent)`,
                    boxShadow: `0 0 8px ${color}`,
                }}
            />
        </div>
    );
}

// ─── Activity log item type ───

interface LogEntry {
    id: number;
    status: string;
    time: string;
    color: string;
}

// ─── Main ControlInterface ───

export function ControlInterface() {
    const [activeTab, setActiveTab] = useState<'metrics' | 'controls'>('metrics');
    const {
        autoRotate,
        setAutoRotate,
        particleDensity,
        setParticleDensity,
        scanning,
        setScanning,
        realMetrics, // Use the REAL hardware metrics
        visualizationMode,
        setVisualizationMode,
    } = useHologram();

    // ─── Live activity log ───
    const logIdRef = useRef(4);
    const [activityLog, setActivityLog] = useState<LogEntry[]>([
        { id: 1, status: 'Hologram matrix loaded', time: 'just now', color: 'var(--emerald)' },
        { id: 2, status: 'Spatial calibration OK', time: 'just now', color: 'var(--cyan)' },
        { id: 3, status: 'Rendering pipeline active', time: 'just now', color: 'var(--neon-blue)' },
        { id: 4, status: 'Hardware monitor ready', time: 'just now', color: 'var(--emerald)' },
    ]);

    const addLogEntry = useCallback((status: string, color: string) => {
        logIdRef.current += 1;
        setActivityLog((prev) => [
            { id: logIdRef.current, status, time: 'just now', color },
            ...prev.slice(0, 3),
        ]);
    }, []);

    // ─── Age log entries ───
    useEffect(() => {
        const interval = setInterval(() => {
            setActivityLog((prev) =>
                prev.map((entry) => {
                    if (entry.time === 'just now') return { ...entry, time: '1s ago' };
                    const match = entry.time.match(/^(\d+)s ago$/);
                    if (match) {
                        const secs = parseInt(match[1]) + 1;
                        return { ...entry, time: `${secs}s ago` };
                    }
                    return entry;
                })
            );
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // ─── Log when scanning starts/stops ───
    const prevScanning = useRef(scanning);
    useEffect(() => {
        if (scanning && !prevScanning.current) {
            addLogEntry('Scan initiated', 'var(--cyan)');
        } else if (!scanning && prevScanning.current) {
            addLogEntry('Scan complete', 'var(--emerald)');
        }
        prevScanning.current = scanning;
    }, [scanning, addLogEntry]);

    const handleScan = () => {
        setScanning(true);
        setTimeout(() => setScanning(false), 3000);
    };

    const handleToggleRotate = () => {
        const next = !autoRotate;
        setAutoRotate(next);
        addLogEntry(next ? 'Auto-rotate enabled' : 'Auto-rotate disabled', 'var(--neon-blue)');
    };

    const handleDensityChange = (val: number) => {
        setParticleDensity(val);
    };

    const handleModeChange = (mode: 'core' | 'network') => {
        if (mode !== visualizationMode) {
            setVisualizationMode(mode);
            addLogEntry(
                `Stream switch: ${mode === 'core' ? 'Quantum Core' : 'Neural Network'}`,
                mode === 'core' ? 'var(--cyan)' : 'var(--neon-blue)'
            );
        }
    };

    // Decide colors based on system health
    const healthColor = realMetrics.health > 80 ? 'var(--emerald)' : realMetrics.health > 50 ? 'var(--cyan)' : 'orange';

    return (
        <div className="control-overlay">
            {/* ───── Top Bar ───── */}
            <div className="control-top-bar">
                <GlassPanel delay={0.1} className="control-header">
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                    >
                        <Layers size={20} color="var(--cyan)" />
                    </motion.div>
                    <div>
                        <div
                            style={{
                                fontSize: '0.65rem',
                                textTransform: 'uppercase',
                                letterSpacing: '2px',
                                color: 'var(--text-secondary)',
                            }}
                        >
                            Holographic Interface
                        </div>
                        <div
                            className="text-gradient"
                            style={{ fontSize: '1.1rem', fontWeight: 700 }}
                        >
                            SPATIAL OS v3.2
                        </div>
                    </div>
                </GlassPanel>

                <GlassPanel delay={0.2} className="control-status">
                    <StatusDot status="online" label="Hardware" />
                    <StatusDot status={scanning ? 'processing' : 'online'} label="Render" />
                    <StatusDot status="online" label="Network" />
                </GlassPanel>
            </div>

            {/* ───── Bottom Panels ───── */}
            <div className="control-bottom-bar">
                {/* Left: Metrics / Controls */}
                <GlassPanel delay={0.3} className="control-left-panel">
                    {/* Tabs */}
                    <div
                        style={{
                            display: 'flex',
                            gap: '0.25rem',
                            marginBottom: '1rem',
                            borderBottom: '1px solid rgba(255,255,255,0.06)',
                            paddingBottom: '0.75rem',
                        }}
                    >
                        {(['metrics', 'controls'] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                style={{
                                    flex: 1,
                                    padding: '0.5rem',
                                    border: 'none',
                                    borderRadius: 6,
                                    background:
                                        activeTab === tab ? 'rgba(0,243,255,0.1)' : 'transparent',
                                    color:
                                        activeTab === tab ? 'var(--cyan)' : 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    letterSpacing: '1px',
                                    transition: 'all 0.3s ease',
                                    fontFamily: 'var(--font-main)',
                                }}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <AnimatePresence mode="wait">
                        {activeTab === 'metrics' ? (
                            <motion.div
                                key="metrics"
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 10 }}
                                transition={{ duration: 0.3 }}
                                style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                            >
                                {/* REAL METRICS RENDERED HERE */}
                                <RealTimeMetric
                                    label="Render FPS"
                                    value={realMetrics.fps || 60}
                                    unit="fps"
                                    icon={Activity}
                                    color={realMetrics.fps >= 55 ? 'var(--emerald)' : 'var(--cyan)'}
                                />
                                <RealTimeMetric
                                    label="GPU Load"
                                    value={realMetrics.gpuPercent || 0}
                                    unit="%"
                                    icon={Cpu}
                                    color={realMetrics.gpuPercent > 80 ? 'orange' : 'var(--cyan)'}
                                />
                                <RealTimeMetric
                                    label="Particles"
                                    value={Math.floor(2048 * (particleDensity / 100))} // Actual rendered amount
                                    unit="pts"
                                    icon={BarChart3}
                                    color="var(--neon-blue)"
                                />
                                <RealTimeMetric
                                    label="Frame Time"
                                    value={realMetrics.frameTimeMs || 0}
                                    unit="ms"
                                    icon={Zap}
                                    color={realMetrics.frameTimeMs > 16 ? 'orange' : 'var(--emerald)'}
                                />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="controls"
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 10 }}
                                transition={{ duration: 0.3 }}
                                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
                            >
                                {/* Data Stream Swap */}
                                <div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            marginBottom: '0.5rem',
                                        }}
                                    >
                                        <Database size={14} color="var(--text-secondary)" />
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            Data Stream
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                                        <button
                                            onClick={() => handleModeChange('core')}
                                            style={{
                                                flex: 1,
                                                padding: '0.4rem',
                                                border: '1px solid',
                                                borderColor: visualizationMode === 'core' ? 'var(--cyan)' : 'transparent',
                                                borderRadius: 4,
                                                background: visualizationMode === 'core' ? 'rgba(0, 243, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                                                color: visualizationMode === 'core' ? '#fff' : 'var(--text-secondary)',
                                                fontSize: '0.7rem',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            Quantum Core
                                        </button>
                                        <button
                                            onClick={() => handleModeChange('network')}
                                            style={{
                                                flex: 1,
                                                padding: '0.4rem',
                                                border: '1px solid',
                                                borderColor: visualizationMode === 'network' ? 'var(--neon-blue)' : 'transparent',
                                                borderRadius: 4,
                                                background: visualizationMode === 'network' ? 'rgba(0, 102, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                                                color: visualizationMode === 'network' ? '#fff' : 'var(--text-secondary)',
                                                fontSize: '0.7rem',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            Neural Network
                                        </button>
                                    </div>
                                </div>

                                {/* Auto Rotate toggle */}
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <RotateCcw size={14} color="var(--text-secondary)" />
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            Auto Rotate
                                        </span>
                                    </div>
                                    <button
                                        onClick={handleToggleRotate}
                                        style={{
                                            width: 40,
                                            height: 22,
                                            borderRadius: 11,
                                            border: 'none',
                                            cursor: 'pointer',
                                            background: autoRotate ? 'var(--cyan)' : 'rgba(255,255,255,0.1)',
                                            position: 'relative',
                                            transition: 'background 0.3s ease',
                                        }}
                                    >
                                        <motion.div
                                            animate={{ x: autoRotate ? 18 : 2 }}
                                            style={{
                                                width: 18,
                                                height: 18,
                                                borderRadius: '50%',
                                                background: '#fff',
                                                position: 'absolute',
                                                top: 2,
                                            }}
                                        />
                                    </button>
                                </div>

                                {/* Density slider */}
                                <div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            marginBottom: '0.5rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <Eye size={14} color="var(--text-secondary)" />
                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                                Density
                                            </span>
                                        </div>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--cyan)' }}>
                                            {particleDensity}%
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={10}
                                        max={100}
                                        value={particleDensity}
                                        onChange={(e) => handleDensityChange(parseInt(e.target.value))}
                                        style={{ width: '100%', accentColor: 'var(--cyan)', cursor: 'pointer' }}
                                    />
                                </div>

                                {/* Scan button */}
                                <button
                                    className="button-holographic"
                                    style={{
                                        width: '100%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        opacity: scanning ? 0.6 : 1,
                                    }}
                                    onClick={handleScan}
                                    disabled={scanning}
                                >
                                    <Radio size={14} style={{ marginRight: 6 }} className={scanning ? 'spin' : ''} />
                                    {scanning ? 'Scanning...' : 'Initialize Scan'}
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </GlassPanel>

                {/* Right: System Log */}
                <GlassPanel delay={0.5} className="control-right-panel">
                    <div
                        style={{
                            fontSize: '0.7rem',
                            textTransform: 'uppercase',
                            letterSpacing: '1.5px',
                            color: 'var(--text-secondary)',
                            marginBottom: '0.75rem',
                        }}
                    >
                        System Activity
                    </div>
                    <AnimatePresence initial={false}>
                        {activityLog.map((item, i) => (
                            <motion.div
                                key={item.id}
                                initial={{ opacity: 0, x: 10, height: 0 }}
                                animate={{ opacity: 1, x: 0, height: 'auto' }}
                                exit={{ opacity: 0, x: -10, height: 0 }}
                                transition={{ duration: 0.3 }}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.5rem 0',
                                    borderBottom:
                                        i < activityLog.length - 1
                                            ? '1px solid rgba(255,255,255,0.04)'
                                            : 'none',
                                    overflow: 'hidden',
                                }}
                            >
                                <ChevronRight size={12} color={item.color} style={{ flexShrink: 0 }} />
                                <span style={{ fontSize: '0.78rem', flex: 1 }}>{item.status}</span>
                                <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', flexShrink: 0 }}>
                                    {item.time}
                                </span>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                    <div style={{ marginTop: '0.75rem' }}>
                        <HoloProgressBar progress={realMetrics.health} color={healthColor} />
                        <div
                            style={{
                                fontSize: '0.65rem',
                                color: 'var(--text-secondary)',
                                marginTop: '0.35rem',
                                textAlign: 'right',
                            }}
                        >
                            Hardware Health: {realMetrics.health}%
                        </div>
                        {/* Show real hardware draw calls below health */}
                        <div style={{
                            fontSize: '0.55rem',
                            color: 'var(--emerald)',
                            marginTop: '0.2rem',
                            textAlign: 'right',
                            opacity: 0.7
                        }}>
                            Draw calls: {realMetrics.drawCalls} | Tris: {realMetrics.triangles}
                        </div>
                    </div>
                </GlassPanel>
            </div>
        </div>
    );
}

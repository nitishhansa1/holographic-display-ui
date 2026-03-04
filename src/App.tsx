import './index.css';
import { HologramProvider } from './context/HologramContext';
import { HologramScene } from './components/HologramScene';
import { ControlInterface } from './components/ControlInterface';

export default function App() {
  return (
    <HologramProvider>
      <div
        style={{
          width: '100vw',
          height: '100vh',
          position: 'relative',
          background:
            'radial-gradient(ellipse at 50% 50%, #0a0a2e 0%, #050510 70%)',
          overflow: 'hidden',
        }}
      >
        {/* 3D Canvas Layer */}
        <HologramScene />

        {/* UI Overlay Layer */}
        <ControlInterface />
      </div>
    </HologramProvider>
  );
}

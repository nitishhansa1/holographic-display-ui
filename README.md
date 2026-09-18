<div align="center">

# 🔮 SPATIAL HUD

**A futuristic 3D spatial interface & holographic control center built with React 19, Three.js, and custom WebGL GLSL shaders.**

Real-time 3D particle visualizations · GPU-accelerated physics · Glassmorphism HUD · Live hardware telemetry

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r183-000000?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

[⚡ **Live Demo**](https://spatial-os.vercel.app) · [✨ Features](#-features) · [🛠 Tech Stack](#-tech-stack) · [🚀 Quick Start](#-quick-start) · [🏗 Architecture](#-architecture) · [🤝 Contributing](#-contributing)

</div>

---

## ✨ Features

### 🌐 3D Visualizations
- **Quantum Core** — 4,000 instanced particles arranged via Fibonacci sphere distribution with custom GLSL vertex/fragment shaders for GPU-driven animation, color, and visibility
- **Neural Network** — 300 nodes with dynamic edge connections, data-flow pulses along lines, and distance-based connection culling in real time
- **Grid Environment** — Infinite holographic grid floor with animated scanning line and depth fog

### 🎮 Interactive Controls
- **Mouse Physics** — Particles repel from cursor with inverse-distance force fields (calculated on GPU)
- **Click Shockwave** — Pulsing expansion effect triggered on click
- **Scan Mode** — Activates a 3-second scan sweep with green color shift and geometry distortion
- **Density Slider** — Dynamically controls active particle/node count (10%–100%)
- **Auto-Rotate Toggle** — Orbital camera rotation with damping
- **Visualization Switcher** — Swap between Quantum Core and Neural Network modes in real-time

### 📊 Real-Time Performance Metrics
- **FPS Counter** — Measured from inside the Three.js render loop (sampled every 500ms)
- **Frame Time** — Average ms per frame over the sample window
- **CPU Load Estimate** — Derived from triangle count + FPS degradation
- **Draw Calls & Triangles** — Pulled directly from `renderer.info`
- **System Health** — Calculated as a percentage of target 60fps

### 🎨 UI Design
- **Glassmorphism Panels** — Frosted glass with `backdrop-filter: blur(12px)`, neon cyan borders, and gradient top-edge highlights
- **Framer Motion Animations** — Staggered entrance animations, tab transitions, and pulsing status indicators
- **Responsive Layout** — Adapts from desktop → tablet → phone with CSS media queries at 1024px, 768px, and 480px breakpoints
- **Activity Log** — Live system event feed with auto-aging timestamps

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | React 19 | Component architecture & state management |
| **Language** | TypeScript 5.9 | Type safety across 3D and UI code |
| **3D Engine** | Three.js r183 | WebGL rendering, instanced meshes, buffer geometries |
| **React ↔ 3D** | React Three Fiber 9 | Declarative Three.js scene graph in JSX |
| **3D Utilities** | Drei 10 | OrbitControls, AdaptiveDpr, AdaptiveEvents |
| **Post-Processing** | R3F Postprocessing 3 | HDR Bloom with luminance thresholding |
| **Animations** | Framer Motion 12 | UI transitions and micro-interactions |
| **Icons** | Lucide React | Consistent icon set (Activity, Cpu, Zap, etc.) |
| **Bundler** | Vite 7 | Sub-second HMR and optimized production builds |
| **Linting** | ESLint 9 + TypeScript ESLint | Code quality enforcement |

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ 
- npm, yarn, or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/nitishhansa1/spatial-hud.git
cd spatial-hud

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

---

## 🏗 Architecture

```
src/
├── main.tsx                          # App entry point
├── App.tsx                           # Root layout — 3D canvas + UI overlay
├── index.css                         # Global styles, glassmorphism, responsive
├── context/
│   └── HologramContext.tsx           # Global state (metrics, controls, mode)
└── components/
    ├── HologramScene.tsx             # Three.js Canvas, camera, lights, postfx
    ├── VolumetricData.tsx            # Quantum Core — 4K instanced particles + GLSL
    ├── NetworkGraph.tsx              # Neural Network — nodes, edges, data flow
    ├── GridEnvironment.tsx           # Holographic grid floor + scan line
    ├── PerformanceMonitor.tsx        # Real FPS/frame-time/draw-call tracker
    ├── ControlInterface.tsx          # Full HUD — metrics, controls, activity log
    └── ui/
        └── GlassPanel.tsx            # Reusable glassmorphism container
```

### Data Flow

```
┌─────────────────────────────────────────────────┐
│                 HologramProvider                │
│  (autoRotate, density, scanning, metrics, mode) │
└────────────────────┬────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
   ┌────▼─────┐          ┌───────▼────────┐
   │  Canvas   │          │  ControlInterface│
   │  (3D)     │          │  (2D Overlay)    │
   └────┬──────┘          └────────────────┘
        │
   ┌────┼─────────────────┐
   │    │                 │
   ▼    ▼                 ▼
 Core  Network   PerformanceMonitor
 (GPU   (CPU      (writes FPS, frame
 shaders) anim)   time back to context)
```

### Key Technical Details

#### GPU-Accelerated Particles (`VolumetricData.tsx`)
The Quantum Core visualization uses **instanced rendering** with `InstancedMesh` for 4,000 particles. Animation, color, and visibility are computed entirely on the GPU through a custom `onBeforeCompile` shader injection:

- **Vertex Shader** — Applies noise-based drift, hover distortion, click pulse, scan pulse, and mouse-repulsion physics
- **Fragment Shader** — HSL color cycling with scan-mode override and per-particle discard for density control
- Uses `InstancedBufferAttribute` for per-particle offset and index data

#### Dynamic Network Graph (`NetworkGraph.tsx`)
The Neural Network uses a different rendering strategy:
- **300 nodes** distributed uniformly within a sphere using spherical coordinates with cubic-root radius for even volume distribution
- **Edge connections** pre-computed by distance threshold, then **culled per-frame** based on drift (nodes bounce off sphere boundaries)
- **Data flow visualization** — sinusoidal brightness pulses travel along edges
- All animation runs on CPU via `useFrame` for maximum interactivity (hover distortion, click pulse)

---

## 🎯 What I Learned

- Writing **custom GLSL shaders** injected via Three.js `onBeforeCompile` 
- **Instanced rendering** for thousands of objects at 60fps
- Bridging **React state** and **Three.js render loop** via Context API
- Building **glassmorphism** UI with proper layering over a 3D canvas
- **Adaptive performance** with `AdaptiveDpr` and real-time FPS measurement

---

## 🤝 Contributing

Contributions are welcome! Here's how:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Ideas for Contributions

- 🎵 Audio-reactive particle mode
- 🌍 Load and display real 3D models (GLTF)
- 📱 Touch gesture controls for mobile
- 🎨 Customizable color themes
- 📈 Additional visualization modes (terrain, fluid, galaxy)

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Built with ☕ and shaders by [Nitish](https://github.com/nitishhansa1)**

⭐ Star this repo if you found it interesting!

</div>

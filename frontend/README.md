# Tunisian Automotive Intelligence — Frontend (Phase F1)

Immersive 3D frontend foundation for **Tunisian Used-Car Price Prediction & Car Recognition**, built with Next.js App Router, React 19, strict TypeScript, Three.js / React Three Fiber, GSAP, Zustand, Tailwind CSS v4, and Zod.

## Current Status: Phase F1 — Foundation & Art Direction

This phase establishes:
- Independent `frontend/` application shell and modular architecture.
- Signature automotive visual palette (`#0B0D0F` Carbon Black, `#202429` Graphite, `#EDEFEF` Titanium White, `#C5FF41` Volt Lime) and typography (`Space Grotesk`, `Inter`, `JetBrains Mono`).
- Persistent `<Canvas>` 3D stage with GSAP deterministic camera preset transitions and an explicit **F1 spatial calibration placeholder rig** (awaiting Phase F2 licensed GLB asset preparation).
- Separated Zustand stores (`useVehicleStore` and `useExperienceStore`) keeping transient per-frame 3D animation values out of React state.
- Provisional Zod validation rules and a future FastAPI-compatible `POST /api/predict` service contract.
- Accessibility foundations: keyboard focus states, reduced-motion handling, muted audio default, and WebGL-unavailable / 2D fallback mode.

## Commands

```bash
cd frontend
npm install
npm run dev        # Start local dev server
npm run typecheck  # Strict TypeScript check
npm run lint       # ESLint check
npm test           # Vitest unit/component tests
npm run build      # Production Next.js build
```

## Architecture Documentation

See [docs/architecture.md](docs/architecture.md) for stack decisions, directory structure, dataset alignment, and Phase F2 readiness.

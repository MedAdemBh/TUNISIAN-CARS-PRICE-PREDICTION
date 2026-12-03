# Frontend Architecture — Phase F1

## 1. Selected Stack & Compatibility

| Technology | Version | Role |
|---|---|---|
| Next.js (App Router) | `^16.5.0` | Application shell, font loading (`next/font/google`), SSR/build pipeline |
| React / React DOM | `^19.3.1` | UI rendering (required peer range `>=19 <19.4` for R3F v9) |
| TypeScript | `^5.8.3` | Strict typing (`strict: true`, `noUncheckedIndexedAccess: true`) |
| Three.js | `^0.187.0` | Core WebGL / 3D math engine |
| `@react-three/fiber` | `^9.8.2` | Declarative persistent Three.js `<Canvas>` |
| `@react-three/drei` | `^10.7.9` | `OrbitControls` and R3F helpers |
| GSAP | `^3.15.1` | Deterministic, interruptible camera preset timelines (single animation orchestrator) |
| Zustand | `^5.1.0` | Separated domain stores (`useVehicleStore`, `useExperienceStore`) |
| Tailwind CSS | `^4.3.5` | Styling layered over CSS custom properties in `src/styles/tokens.css` |
| Zod | `^4.3.6` | Provisional runtime validation of `VehicleConfiguration` |
| Lucide React | `^1.86.0` | Minimal technical iconography |
| Vitest + Testing Library | `^5.1.2` | Schema, store, and shell unit/component tests |

## 2. Directory Layout

```text
frontend/
├── docs/
│   └── architecture.md
├── public/                     # Reserved for F2+ GLB models, textures, HDRIs, audio
├── src/
│   ├── animations/             # GSAP timelines (cameraTimeline.ts)
│   ├── app/                    # Next.js App Router layout, page, globals.css
│   ├── components/
│   │   ├── layout/             # AppShell.tsx
│   │   └── three/              # PersistentCanvas, StudioScene, CameraRig, PlaceholderChassis, CanvasErrorBoundary
│   ├── config/                 # theme.ts, stages.ts, i18n.ts
│   ├── hooks/                  # usePrefersReducedMotion.ts
│   ├── lib/                    # webgl.ts
│   ├── schemas/                # vehicle.schema.ts (Zod)
│   ├── services/               # valuation.service.ts (FastAPI POST /api/predict contract)
│   ├── stores/                 # useVehicleStore.ts, useExperienceStore.ts
│   ├── styles/                 # tokens.css
│   └── types/                  # vehicle.ts
└── tests/                      # Vitest setup + unit/component test suites
```

## 3. Dataset & Backend Contract Alignment

User input fields in `VehicleConfiguration` map strictly to the 11 ML input attributes in `data/raw/data_dictionary.md`:
`brand`, `model`, `year`, `mileage_km`, `fuel`, `transmission`, `horsepower_cv`, `engine_capacity`, `body_type`, `condition`, `governorate`.

Internal audit and target columns (`listing_id`, `source`, `collection_date`, `title`, `price_tnd`) are excluded from user input models. Validation rules in `src/schemas/vehicle.schema.ts` are **provisional** and allow `null` values until Python Phase 4 (Cleaning) and Phase 5 (ML Evaluation) finalize accepted categories and ranges.

## 4. Persistent 3D & Animation Discipline

- `PersistentCanvas` mounts once inside `AppShell` and never unmounts across stage transitions.
- `CameraRig` executes GSAP timelines via `transitionCameraToPreset`, calling `gsap.killTweensOf` and returning timeline cleanup on unmount or interruption.
- Transient frame values are mutated directly on Three.js refs inside `useFrame`—never dispatched to Zustand.
- `PlaceholderChassis` is an explicit F1 calibration proxy structured around the target `CustomCar` logical hierarchy (`Body`, `Interior`, `Hood`, `Wheels`, `Headlights`) ready for Phase F2 GLB replacement.

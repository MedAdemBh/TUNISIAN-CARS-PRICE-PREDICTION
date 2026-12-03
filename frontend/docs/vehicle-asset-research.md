# Phase F2 — Vehicle Asset Research & Selection Gate Report

## 1. F1 Browser Verification Resolution

Isolated Chromium verification was resolved by installing `playwright-core` (`devDependency`) and launching `/usr/bin/google-chrome` (`Google Chrome 155.0.8059.79`) with headless WebGL (`--use-gl=angle --use-angle=swiftshader`), without touching any personal Chrome profile.

Verified against `next start`:
- Application loads cleanly with **0 console errors** and **0 page errors** (added `src/app/icon.svg` to eliminate the initial `/favicon.ico` 404).
- Real WebGL initializes (`WEBGL:ready`) and renders the F1 calibration wireframe rig and Volt Lime datum ring.
- Persistent `<Canvas>` DOM node remains mounted across stage transitions (`01 · Arrival` → `03 · Engine Bay`) and camera preset switches (`valuation`).
- Fixed a bug uncovered during testing in `src/components/three/PersistentCanvas.tsx` where toggling `2D ACCESSIBLE VIEW` off could leave `webglStatus` trapped in `"error"` due to `webglcontextlost` firing on unmount.
- Desktop (`1280×800`) and mobile (`390×844`) viewports render with zero horizontal overflow (`scrollWidth === innerWidth`).

---

## 2. Candidate Comparison (Verified vs. Unverified Claims)

| Criterion | Candidate 1: **CarConcept** (Khronos Group) | Candidate 2: **GT Concept – Original Sports Car Animated** | Candidate 3: **Ferrari 458 Italia (`ferrari.glb`)** | Candidate 4: **Koenigsegg Jesko Draco Red 2020** |
|---|---|---|---|---|
| **Source URL** | `https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept` | `https://sketchfab.com/3d-models/gt-concept-original-sports-car-animated-2ac859c178a5436bafc8a0d9ecf73794` | `https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/ferrari.glb` | `https://sketchfab.com/3d-models/koenigsegg-jesko-draco-red-2020-e115ce7ae66a425c88f52df9f15ccc1d` |
| **Creator** | Darmstadt Graphics Group GmbH / Eric Chadwick (from CC0 *Free Concept Car 004* by Unity Fan) | `muhamedbiri111` | `vicent091036` (hosted in `mrdoob/three.js`) | `MdMahib` |
| **License** | **CC BY 4.0** (attribution required; commercial use allowed; Khronos legal mark notice) | **CC BY 4.0** (attribution required; commercial use allowed) | **CC BY 4.0** (copyright); carries Ferrari OEM trademarks | **CC BY 4.0** (copyright); carries Koenigsegg OEM trademarks |
| **Price / Access** | Free, direct download without login | Free on Sketchfab, **requires Sketchfab account login to download** | Free, direct download without login | Free on Sketchfab, **requires Sketchfab account login to download** |
| **Formats** | `.glb` (11.78 MB), `.gltf` + JPG, `.gltf` + KTX2 + Draco | Sketchfab auto-converted `.glb`/`.gltf` (unverified locally) | `.glb` (1.68 MB, Draco-compressed) | FBX, OBJ, MAX16 + Sketchfab `.glb` (unverified locally) |
| **Geometry** | **Verified**: 162,766 verts / 213,347 tris (97 meshes, 101 nodes) | *API metadata*: 64,373 verts / 119,746 faces, 4 animations | **Verified**: 58 nodes (Draco-compressed; exact count not decoded in Python) | *API metadata*: 148,088 verts / 244,611 faces |
| **Textures / PBR** | **Verified**: 14 maps + clearcoat, metallic flake normal, glass transmission, **built-in `Torched Graphite` variant** | *Creator description*: Metallic clearcoat paint, tinted glass, LED strips | **Verified**: Clearcoat paint, leather, carbon trim, glass | *Creator description*: PBR PNG maps |
| **Wheels** | **Verified**: 4 separate groups (`WheelFrontL/R`, `WheelRearL/R`) with rims, brake discs & pads (note: pre-baked rotation matrices in raw sample) | *Creator description*: `Wheels_Spin` animation, fixed brake calipers | **Verified**: 4 separate wheels (`wheel_fl/fr/rl/rr`) + tires, rims, brakes | *Creator description*: Detached wheels & calipers |
| **Hood & Engine** | **Verified limitation**: Opening `BodyHood` with hinge pivot, **but `Engine` (node 5) is only 88 verts / 60 tris** — a smooth enclosed cover box with a generic bump texture (`Mechanical_N.jpg`), not a multi-part mechanical engine | *Creator description (unverified locally)*: `Hood_Open_Close` reveals engine bay with engine, covers, and strut brace | **Verified missing**: No opening hood, no engine bay | *Creator description (unverified locally)*: Interior, engine, hood, trunk detached |
| **Doors & Interior** | **Verified**: Opening `BodyDoorLColor1` / `BodyDoorRColor1` with hinge pivots + full cockpit (seats, pedals, dash, steering wheel) | *Creator description (unverified locally)*: `Doors_Open_Close` on hinges + seats, dash, steering wheel, console | **Verified partial**: Detailed cockpit & steering wheel, **but doors do not open** | *Creator description (unverified locally)*: Detailed interior & doors |
| **Suitability** | Best legal/licensing/aesthetic fit (`Torched Graphite`, zero OEM logos), **weak engine-bay geometry** | Strongest *claimed* feature match (original GT car + animated doors/hood/engine), **blocked by Sketchfab login & unverified locally** | Unsuitable: no opening hood/doors/engine + Ferrari trademarks | Unsuitable: real-world OEM branding, heavy FBX/MAX pipeline, Sketchfab login |

> Note: Game-ripped Sketchfab models (e.g., `2019 Chevrolet Corvette C8 Stingray` crediting *Forza Horizon 4*) were excluded due to licensing risk despite CC tags.

---

## 3. Selection Gate Status (Pending Decision)

Per Section 6 and Section 19 of the Phase F2 brief:
- Blender is **not installed** in this environment (`which blender` returned none), and Sketchfab downloads require user authentication.
- No single immediately downloadable unauthenticated asset satisfies **all** requirements simultaneously at production fidelity—specifically:
  - **Candidate 1 (`CarConcept.glb`)** is directly downloadable, CC BY 4.0, trademark-clean, has opening doors/hood, a detailed cockpit, 4 wheels + brakes, and a built-in `Torched Graphite` variant, **but its `Engine` node is an 88-vertex / 60-triangle smooth box** rather than a detailed multi-part engine bay for flagship Scene 03.
  - **Candidate 2 (`GT Concept – Original Sports Car Animated`)** claims full animations + engine bay + cockpit + original non-branded GT design under CC BY 4.0, **but requires a Sketchfab login to download and inspect**.

### Recommended Options for Approval
1. **Option A (Recommended — Best Quality):** Download Candidate 2 (`GT Concept – Original Sports Car Animated`) from Sketchfab into `frontend/public/models/signature-car/source/` (via your Sketchfab account) so we can inspect its actual `.glb` hierarchy, pivots, engine bay, and cockpit before finalizing integration.
2. **Option B (Hybrid Open-Source — No Sketchfab Login Needed):** Approve using **Candidate 1 (`CarConcept.glb`, Khronos Group, CC BY 4.0)** in `Torched Graphite` for F2, and either:
   - **B1**: Combine `CarConcept.glb` with a compatible CC0/CC-BY detailed 3D engine assembly (replacing/augmenting its 60-tri `Engine` node using `@gltf-transform/core` or Blender), or
   - **B2**: Accept `CarConcept.glb`'s simplified `Engine` block for F2 and upgrade the engine bay later before Scene 03 (F6).
3. **Option C:** Provide/approve a custom or paid commercial `.glb` asset prepared externally in Blender.

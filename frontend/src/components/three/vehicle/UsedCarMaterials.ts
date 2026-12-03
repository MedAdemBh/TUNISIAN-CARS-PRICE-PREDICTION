import * as THREE from "three";

export interface UsedCarTextureSet {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Deterministic pseudo-random generator for reproducible subtle surface wear.
 */
function createSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates subtle procedural PBR maps for an authentic, roadworthy aged red finish:
 * - Slightly faded vintage red/burgundy tone variation
 * - Uneven clearcoat oxidation in roughnessMap
 * - Fine micro-scratches and wash swirls in bumpMap
 */
export function createAgedRedTextureSet(): UsedCarTextureSet {
  const size = 512;
  const rand = createSeededRandom(1996);

  // 1. Subtle faded red color variation map
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  // 2. Roughness map (oxidized patches + micro-swirls)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  // 3. Bump map (fine everyday hairline scratches)
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (cCtx && rCtx && bCtx) {
    // Base vintage faded crimson-red (#942628)
    cCtx.fillStyle = "#942628";
    cCtx.fillRect(0, 0, size, size);

    // Base mid-roughness grey (~0.45)
    rCtx.fillStyle = "rgb(118, 118, 118)";
    rCtx.fillRect(0, 0, size, size);

    // Neutral mid-grey bump height
    bCtx.fillStyle = "rgb(128, 128, 128)";
    bCtx.fillRect(0, 0, size, size);

    // Soft sun-fade blotches
    for (let i = 0; i < 42; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 28 + rand() * 75;
      const fadeGrad = cCtx.createRadialGradient(x, y, 2, x, y, r);
      const isFaded = rand() > 0.35;
      fadeGrad.addColorStop(0, isFaded ? "rgba(176, 62, 58, 0.22)" : "rgba(110, 26, 28, 0.20)");
      fadeGrad.addColorStop(1, "rgba(148, 38, 40, 0)");
      cCtx.fillStyle = fadeGrad;
      cCtx.fillRect(x - r, y - r, r * 2, r * 2);

      const roughGrad = rCtx.createRadialGradient(x, y, 2, x, y, r);
      const roughVal = Math.floor(145 + rand() * 55);
      roughGrad.addColorStop(0, `rgba(${roughVal}, ${roughVal}, ${roughVal}, 0.28)`);
      roughGrad.addColorStop(1, "rgba(118, 118, 118, 0)");
      rCtx.fillStyle = roughGrad;
      rCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Fine hairline scratches & road-use micro-wear
    for (let i = 0; i < 160; i++) {
      const x1 = rand() * size;
      const y1 = rand() * size;
      const angle = (rand() - 0.5) * 0.6;
      const len = 8 + rand() * 34;
      const x2 = x1 + Math.cos(angle) * len;
      const y2 = y1 + Math.sin(angle) * len;

      bCtx.strokeStyle = rand() > 0.5 ? "rgba(85, 85, 85, 0.42)" : "rgba(155, 155, 155, 0.25)";
      bCtx.lineWidth = 0.7 + rand() * 0.9;
      bCtx.beginPath();
      bCtx.moveTo(x1, y1);
      bCtx.lineTo(x2, y2);
      bCtx.stroke();

      rCtx.strokeStyle = "rgba(195, 195, 195, 0.32)";
      rCtx.lineWidth = 0.8 + rand() * 0.8;
      rCtx.beginPath();
      rCtx.moveTo(x1, y1);
      rCtx.lineTo(x2, y2);
      rCtx.stroke();

      // Subtle lighter primer/clearcoat scuff on a few scratches
      if (i % 7 === 0) {
        cCtx.strokeStyle = "rgba(190, 120, 115, 0.24)";
        cCtx.lineWidth = 0.9;
        cCtx.beginPath();
        cCtx.moveTo(x1, y1);
        cCtx.lineTo(x2, y2);
        cCtx.stroke();
      }
    }
  }

  const configureTex = (canvas: HTMLCanvasElement, isSRGB: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const colorMap = configureTex(colorCanvas, true);
  const roughnessMap = configureTex(roughCanvas, false);
  const bumpMap = configureTex(bumpCanvas, false);

  return {
    colorMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      colorMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Applies realistic aged/used PBR treatment to the CC0 hatchback materials.
 */
export function applyUsedCarAgedRedMaterials(
  root: THREE.Object3D,
  textures: UsedCarTextureSet,
  headlightsOn: boolean
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) {
      return;
    }

    const isGlass =
      obj.name.toLowerCase().includes("glazing") ||
      obj.name.toLowerCase().includes("glass") ||
      obj.name.toLowerCase().includes("lens");

    obj.castShadow = !isGlass;
    obj.receiveShadow = true;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) {
        continue;
      }

      const mName = mat.name.toLowerCase();
      mat.envMapIntensity = 0.95;

      if (mName === "paint") {
        mat.color.set("#FFFFFF"); // Modulated by vintage red colorMap
        mat.map = textures.colorMap;
        mat.roughnessMap = textures.roughnessMap;
        mat.bumpMap = textures.bumpMap;
        mat.bumpScale = 0.0022;
        mat.metalness = 0.22;
        mat.roughness = 0.72;
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = 0.34;
          mat.clearcoatRoughness = 0.38;
        }
        mat.needsUpdate = true;
      } else if (mName.startsWith("rubber")) {
        // Worn everyday charcoal tire rubber
        mat.color.set("#25272A");
        mat.roughness = 0.88;
        mat.metalness = 0.02;
      } else if (mName.startsWith("steel")) {
        // Older alloy wheel finish with mild brake-dust dulling
        mat.color.set("#A4A8AE");
        mat.metalness = 0.72;
        mat.roughness = 0.38;
      } else if (mName === "chrome") {
        mat.color.set("#C8CCD0");
        mat.metalness = 0.85;
        mat.roughness = 0.28;
      } else if (mName === "interior") {
        mat.color.set("#2B2D30");
        mat.roughness = 0.85;
      } else if (mName === "clearlens") {
        mat.emissive.setHex(0xfff0d4);
        mat.emissiveIntensity = headlightsOn ? 1.1 : 0.05;
      } else if (mName === "redlens") {
        mat.emissive.setHex(0xb81d1d);
        mat.emissiveIntensity = headlightsOn ? 1.2 : 0.12;
      }
    }
  });
}

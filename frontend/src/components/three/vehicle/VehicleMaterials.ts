import * as THREE from "three";
import type { GLTF } from "three-stdlib";
import type { VehiclePaintVariant } from "@/components/three/vehicle/vehicleAsset.types";

interface GltfVariantMapping {
  material: number;
  variants: number[];
}

interface GltfVariantExtension {
  mappings?: GltfVariantMapping[];
}

interface GltfRootVariantsExtension {
  variants?: Array<{ name: string }>;
}

interface CachedPaintSnapshot {
  color: THREE.Color;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
}

const originalPaintCache = new WeakMap<THREE.Material, CachedPaintSnapshot>();

function cacheOriginalPaint(mat: THREE.MeshStandardMaterial): void {
  if (originalPaintCache.has(mat)) {
    return;
  }
  const snapshot: CachedPaintSnapshot = {
    color: mat.color.clone(),
    metalness: mat.metalness,
    roughness: mat.roughness,
  };
  if (mat instanceof THREE.MeshPhysicalMaterial) {
    snapshot.clearcoat = mat.clearcoat;
    snapshot.clearcoatRoughness = mat.clearcoatRoughness;
  }
  originalPaintCache.set(mat, snapshot);
}

function restoreOriginalPaint(mat: THREE.MeshStandardMaterial): void {
  const cached = originalPaintCache.get(mat);
  if (!cached) {
    return;
  }
  mat.color.copy(cached.color);
  mat.metalness = cached.metalness;
  mat.roughness = cached.roughness;
  if (mat instanceof THREE.MeshPhysicalMaterial && cached.clearcoat !== undefined) {
    mat.clearcoat = cached.clearcoat;
    mat.clearcoatRoughness = cached.clearcoatRoughness ?? mat.clearcoatRoughness;
  }
  mat.needsUpdate = true;
}

/**
 * Applies a KHR_materials_variants preset or the non-destructive Silver Metallic studio finish.
 */
export async function applyGltfMaterialVariant(
  gltf: GLTF,
  variantName: VehiclePaintVariant
): Promise<void> {
  const baseVariant = variantName === "Silver Metallic" ? "Torched Graphite" : variantName;
  const parser = gltf.parser;
  const rootExt = parser?.json?.extensions?.KHR_materials_variants as
    | GltfRootVariantsExtension
    | undefined;
  const variants = rootExt?.variants ?? [];
  const variantIndex = variants.findIndex((v) => v.name === baseVariant);
  if (variantIndex === -1) {
    return;
  }

  const tasks: Array<Promise<void>> = [];

  gltf.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) {
      return;
    }
    const ext = obj.userData?.gltfExtensions?.KHR_materials_variants as
      | GltfVariantExtension
      | undefined;
    if (!ext?.mappings) {
      return;
    }
    const match = ext.mappings.find((m) => m.variants.includes(variantIndex));
    if (!match) {
      return;
    }

    tasks.push(
      parser.getDependency("material", match.material).then((mat: THREE.Material) => {
        obj.material = mat;
        if (mat instanceof THREE.MeshStandardMaterial) {
          if (mat.name === "Paint 1 Graphite") {
            cacheOriginalPaint(mat);
            if (variantName === "Silver Metallic") {
              mat.color.set("#B5BCC4");
              mat.metalness = 0.88;
              mat.roughness = 0.24;
              if (mat instanceof THREE.MeshPhysicalMaterial) {
                mat.clearcoat = 1.0;
                mat.clearcoatRoughness = 0.08;
              }
            } else {
              restoreOriginalPaint(mat);
            }
          }
        }
        configureMaterialForStudio(mat);
      })
    );
  });

  await Promise.all(tasks);
}

/**
 * Applies consistent shadow flags and balanced white-studio PBR tuning across vehicle meshes.
 */
export function configureVehicleMaterials(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) {
      return;
    }

    const isGlass =
      obj.name.toLowerCase().includes("window") ||
      obj.name.toLowerCase().includes("windshield");

    obj.castShadow = !isGlass;
    obj.receiveShadow = true;

    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      if (mat) {
        configureMaterialForStudio(mat);
      }
    }
  });
}

function configureMaterialForStudio(material: THREE.Material): void {
  if (material instanceof THREE.MeshStandardMaterial) {
    material.envMapIntensity = 1.05;
    material.needsUpdate = true;
  }
}

/**
 * Toggles emissive intensity on headlight and taillight meshes without mutating unrelated materials.
 */
export function setVehicleLightsEmissive(
  headlights: THREE.Object3D[],
  taillights: THREE.Object3D[],
  enabled: boolean
): void {
  const apply = (objects: THREE.Object3D[], intensity: number, fallbackColor: number) => {
    for (const root of objects) {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) {
          return;
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (enabled && mat.emissive.getHex() === 0x000000) {
              mat.emissive.setHex(fallbackColor);
            }
            mat.emissiveIntensity = intensity;
          }
        }
      });
    }
  };

  apply(headlights, enabled ? 2.0 : 0.15, 0xf2f7ff);
  apply(taillights, enabled ? 1.8 : 0.25, 0xd92626);
}

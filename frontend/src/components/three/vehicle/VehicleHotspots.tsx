"use client";

import { Billboard } from "@react-three/drei";
import { useExperienceStore } from "@/stores/useExperienceStore";

/**
 * Representative 3D hotspot preview anchored to the front emblem/grille area.
 */
export function VehicleHotspots() {
  const activeField = useExperienceStore((s) => s.activeField);
  const activeVehicle = useExperienceStore((s) => s.activeVehicle);
  const setActiveField = useExperienceStore((s) => s.setActiveField);
  const simplified2DMode = useExperienceStore((s) => s.simplified2DMode);

  if (simplified2DMode) {
    return null;
  }

  if (activeField !== null && activeField !== "brand") {
    return null;
  }

  const isBrandActive = activeField === "brand";
  const anchorPos: [number, number, number] =
    activeVehicle === "used-car" ? [0, 0.62, 2.09] : [0, 0.56, 2.16];

  return (
    <Billboard position={anchorPos} follow>
      <group
        onClick={(e) => {
          e.stopPropagation();
          setActiveField(isBrandActive ? null : "brand");
        }}
        onPointerOver={() => {
          if (typeof document !== "undefined") {
            document.body.style.cursor = "pointer";
          }
        }}
        onPointerOut={() => {
          if (typeof document !== "undefined") {
            document.body.style.cursor = "auto";
          }
        }}
      >
        <mesh>
          <ringGeometry args={[0.042, 0.056, 32]} />
          <meshBasicMaterial color="#111111" transparent opacity={0.88} />
        </mesh>
        <mesh position={[0, 0, -0.001]}>
          <circleGeometry args={[0.042, 32]} />
          <meshBasicMaterial
            color={isBrandActive ? "#000000" : "#FFFFFF"}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh position={[0, 0, 0.001]}>
          <circleGeometry args={[0.015, 24]} />
          <meshBasicMaterial color={isBrandActive ? "#FFFFFF" : "#111111"} />
        </mesh>
      </group>
    </Billboard>
  );
}

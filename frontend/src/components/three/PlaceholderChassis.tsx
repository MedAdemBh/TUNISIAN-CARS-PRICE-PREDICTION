"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { THEME_COLORS } from "@/config/theme";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * F1 Technical Calibration Placeholder Rig.
 *
 * Intentionally represents a spatial calibration wireframe / datum proxy
 * (NOT a production car asset). Mirrors the target CustomCar logical hierarchy
 * so Phase F2 can swap in an inspected, licensed GLB asset cleanly.
 */
export function PlaceholderChassis() {
  const rootRef = useRef<THREE.Group | null>(null);
  const beaconRef = useRef<THREE.Mesh | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const geometries = useMemo(() => {
    const bodyBox = new THREE.BoxGeometry(1.88, 0.56, 4.32);
    const cabinBox = new THREE.BoxGeometry(1.48, 0.42, 1.95);
    const hoodBox = new THREE.BoxGeometry(1.52, 0.12, 1.25);
    const wheelCylinder = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24);
    const lightStrip = new THREE.BoxGeometry(0.38, 0.06, 0.06);
    return {
      bodyBox,
      bodyEdges: new THREE.EdgesGeometry(bodyBox),
      cabinBox,
      cabinEdges: new THREE.EdgesGeometry(cabinBox),
      hoodBox,
      hoodEdges: new THREE.EdgesGeometry(hoodBox),
      wheelCylinder,
      lightStrip,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((geo) => geo.dispose());
    };
  }, [geometries]);

  // Subtle calibration pulse on the front datum beacon; zero React state updates per frame.
  useFrame((state) => {
    if (reducedMotion || !beaconRef.current) {
      return;
    }
    const material = beaconRef.current.material;
    if (material instanceof THREE.MeshStandardMaterial) {
      material.emissiveIntensity = 0.7 + Math.sin(state.clock.elapsedTime * 2.2) * 0.3;
    }
  });

  const wheelPositions: Array<{ name: string; pos: [number, number, number] }> = [
    { name: "FrontLeft", pos: [0.92, 0.34, 1.35] },
    { name: "FrontRight", pos: [-0.92, 0.34, 1.35] },
    { name: "RearLeft", pos: [0.92, 0.34, -1.35] },
    { name: "RearRight", pos: [-0.92, 0.34, -1.35] },
  ];

  return (
    <group ref={rootRef} name="CustomCar_F1CalibrationProxy">
      {/* Body proxy */}
      <group name="Body" position={[0, 0.56, 0]}>
        <mesh geometry={geometries.bodyBox} castShadow receiveShadow>
          <meshStandardMaterial
            color={THEME_COLORS.primaryText}
            roughness={0.55}
            metalness={0.35}
            transparent
            opacity={0.78}
          />
        </mesh>
        <lineSegments geometry={geometries.bodyEdges}>
          <lineBasicMaterial color={THEME_COLORS.secondaryText} />
        </lineSegments>
      </group>

      {/* Cabin / Windows / Interior volume proxy */}
      <group name="Interior" position={[0, 1.02, -0.18]}>
        <mesh geometry={geometries.cabinBox} castShadow>
          <meshStandardMaterial
            color={THEME_COLORS.black}
            roughness={0.35}
            metalness={0.5}
            transparent
            opacity={0.62}
          />
        </mesh>
        <lineSegments geometry={geometries.cabinEdges}>
          <lineBasicMaterial color={THEME_COLORS.borderGrey} />
        </lineSegments>
      </group>

      {/* Hood & Engine bay datum */}
      <group name="Hood" position={[0, 0.86, 1.28]}>
        <mesh geometry={geometries.hoodBox}>
          <meshStandardMaterial color={THEME_COLORS.primaryText} roughness={0.4} metalness={0.45} />
        </mesh>
        <lineSegments geometry={geometries.hoodEdges}>
          <lineBasicMaterial color={THEME_COLORS.primaryText} />
        </lineSegments>
      </group>

      {/* Wheel-pod spatial anchors */}
      <group name="Wheels">
        {wheelPositions.map((wheel) => (
          <mesh
            key={wheel.name}
            name={wheel.name}
            geometry={geometries.wheelCylinder}
            position={wheel.pos}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <meshStandardMaterial color="#14181C" roughness={0.75} metalness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Front headlight datum strips */}
      <group name="Headlights" position={[0, 0.62, 2.17]}>
        <mesh ref={beaconRef} geometry={geometries.lightStrip} position={[0.62, 0, 0]}>
          <meshStandardMaterial
            color={THEME_COLORS.white}
            emissive={THEME_COLORS.white}
            emissiveIntensity={0.85}
          />
        </mesh>
        <mesh geometry={geometries.lightStrip} position={[-0.62, 0, 0]}>
          <meshStandardMaterial
            color={THEME_COLORS.white}
            emissive={THEME_COLORS.white}
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>
    </group>
  );
}

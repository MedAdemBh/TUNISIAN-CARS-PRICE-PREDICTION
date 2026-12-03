"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { DriftStateRef } from "@/animations/driftTimeline";
import { CameraRig } from "@/components/three/CameraRig";
import { TireSmoke } from "@/components/three/vehicle/TireSmoke";
import { VehicleAsset } from "@/components/three/vehicle/VehicleAsset";
import { VehicleHotspots } from "@/components/three/vehicle/VehicleHotspots";
import { THEME_COLORS } from "@/config/theme";
import { useExperienceStore } from "@/stores/useExperienceStore";

export function StudioScene() {
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const vehicleDiagnostics = useExperienceStore((s) => s.vehicleDiagnostics);
  const introPlaying = useExperienceStore((s) => s.introPlaying);
  const shadowsEnabled = graphicsQuality !== "low";

  const vehicleMotionRef = useRef<THREE.Group | null>(null);
  const driftStateRef = useRef<DriftStateRef>({
    active: false,
    wheelRollRad: 0,
    steerDeg: 0,
    smokeIntensity: 0,
    headlightsOn: true,
  });

  const backgroundColor = useMemo(() => new THREE.Color(THEME_COLORS.white), []);

  return (
    <>
      <color attach="background" args={[backgroundColor]} />
      <fog attach="fog" args={[THEME_COLORS.white, 14, 34]} />

      {/* Seamless white automotive photography studio softbox reflections */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          {/* Large overhead softbox */}
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FFFFFF"
            scale={[12, 5, 1]}
            position={[0, 6, -2]}
          />
          {/* Left & right controlled strip reflectors for body contour definition */}
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#EAECEF"
            scale={[10, 2.2, 1]}
            position={[-7, 2.5, 1]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#EAECEF"
            scale={[10, 2.2, 1]}
            position={[7, 2.5, 1]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          {/* Subtle dark horizon band to preserve metallic silhouette contrast against white */}
          <Lightformer
            form="ring"
            intensity={0.3}
            color="#3A4048"
            scale={[16, 16, 1]}
            position={[0, -2, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>
      </Environment>

      {/* Balanced studio illumination */}
      <ambientLight intensity={0.45} color={THEME_COLORS.white} />
      <directionalLight
        position={[5.5, 8.5, 5]}
        intensity={1.45}
        color="#FFFDF9"
        castShadow={shadowsEnabled}
        shadow-mapSize-width={graphicsQuality === "high" ? 1024 : 512}
        shadow-mapSize-height={graphicsQuality === "high" ? 1024 : 512}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 4, -5]} intensity={0.85} color="#EEF2F6" />

      {/* Seamless infinity studio floor (shadowMaterial is invisible except for soft shadows) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow={shadowsEnabled}>
        <planeGeometry args={[64, 64]} />
        <shadowMaterial transparent opacity={0.12} />
      </mesh>

      {/* Grounding contact shadows (shown once parked; real-time directional shadow tracks drift) */}
      {!introPlaying && (
        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={0.42}
          scale={9.5}
          blur={2.1}
          far={3.2}
          resolution={graphicsQuality === "high" ? 512 : 256}
          frames={graphicsQuality === "low" ? 1 : Infinity}
          color="#111111"
        />
      )}

      <group ref={vehicleMotionRef}>
        <VehicleAsset diagnostics={vehicleDiagnostics} driftStateRef={driftStateRef} />
      </group>
      <TireSmoke driftStateRef={driftStateRef} vehicleMotionRef={vehicleMotionRef} />
      {!introPlaying && <VehicleHotspots />}
      <CameraRig vehicleMotionRef={vehicleMotionRef} driftStateRef={driftStateRef} />
    </>
  );
}

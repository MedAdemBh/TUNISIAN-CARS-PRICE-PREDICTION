"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { MeshoptDecoder } from "meshoptimizer";
import type { RefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { GLTF } from "three-stdlib";
import type { DriftStateRef } from "@/animations/driftTimeline";
import {
  applyUsedCarAgedRedMaterials,
  createAgedRedTextureSet,
} from "@/components/three/vehicle/UsedCarMaterials";
import {
  applyVehicleWheelMotion,
  buildUsedCarRig,
} from "@/components/three/vehicle/VehicleRig";
import type {
  VehicleDiagnosticState,
  VehicleRig,
} from "@/components/three/vehicle/vehicleAsset.types";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useExperienceStore } from "@/stores/useExperienceStore";

export const USED_CAR_GLB_PATH = "/models/used-car/car.glb";

interface UsedCarModelProps {
  diagnostics: VehicleDiagnosticState;
  driftStateRef?: RefObject<DriftStateRef>;
  onRigReady?: (rig: VehicleRig) => void;
}

export function UsedCarModel({ diagnostics, driftStateRef, onRigReady }: UsedCarModelProps) {
  const reducedMotion = usePrefersReducedMotion();
  const setAssetStatus = useExperienceStore((s) => s.setAssetStatus);
  const rigRef = useRef<VehicleRig | null>(null);
  const lastDriftLightsRef = useRef<boolean | null>(null);

  const gltf = useGLTF(USED_CAR_GLB_PATH, false, false, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }) as unknown as GLTF;

  const textures = useMemo(() => createAgedRedTextureSet(), []);
  const builtRig = useMemo(() => buildUsedCarRig(gltf.scene), [gltf.scene]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  useEffect(() => {
    rigRef.current = builtRig;
    setAssetStatus("ready");
    onRigReady?.(builtRig);
  }, [builtRig, onRigReady, setAssetStatus]);

  useEffect(() => {
    applyUsedCarAgedRedMaterials(builtRig.root, textures, diagnostics.headlightsOn);
  }, [builtRig, textures, diagnostics.headlightsOn]);

  useFrame((_, delta) => {
    const rig = rigRef.current;
    if (!rig) {
      return;
    }

    const drift = driftStateRef?.current;
    if (drift?.active) {
      applyVehicleWheelMotion(
        rig,
        "used-car",
        drift.wheelRollRad,
        THREE.MathUtils.degToRad(drift.steerDeg)
      );
      if (lastDriftLightsRef.current !== drift.headlightsOn) {
        lastDriftLightsRef.current = drift.headlightsOn;
        applyUsedCarAgedRedMaterials(rig.root, textures, drift.headlightsOn);
      }
      return;
    }

    if (lastDriftLightsRef.current !== null) {
      lastDriftLightsRef.current = null;
      applyUsedCarAgedRedMaterials(rig.root, textures, diagnostics.headlightsOn);
    }

    const lerpAlpha = reducedMotion ? 1 : Math.min(1, delta * 6.5);

    // Front wheel steering around +Y inside unrotated (-X forward) car space
    const targetSteerRad = THREE.MathUtils.degToRad(diagnostics.steerAngleDeg);
    for (const frontWheel of [rig.wheels.frontLeft, rig.wheels.frontRight]) {
      if (frontWheel?.steerPivot) {
        frontWheel.steerPivot.rotation.y = THREE.MathUtils.lerp(
          frontWheel.steerPivot.rotation.y,
          targetSteerRad,
          lerpAlpha
        );
      }
    }

    // Wheel rolling around +Z axle inside unrotated (-X forward) car space
    if (diagnostics.wheelsSpinning && !reducedMotion) {
      const spinDelta = delta * 3.8;
      for (const wheel of [
        rig.wheels.frontLeft,
        rig.wheels.frontRight,
        rig.wheels.rearLeft,
        rig.wheels.rearRight,
      ]) {
        if (wheel) {
          wheel.rollPivot.rotation.z += spinDelta;
        }
      }
    }
  });

  return <primitive object={builtRig.root} />;
}

useGLTF.preload(USED_CAR_GLB_PATH, false, false, (loader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
});

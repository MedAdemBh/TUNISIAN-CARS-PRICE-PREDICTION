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
  applyGltfMaterialVariant,
  configureVehicleMaterials,
  setVehicleLightsEmissive,
} from "@/components/three/vehicle/VehicleMaterials";
import {
  applyVehicleWheelMotion,
  buildVehicleRig,
} from "@/components/three/vehicle/VehicleRig";
import type {
  VehicleDiagnosticState,
  VehicleRig,
} from "@/components/three/vehicle/vehicleAsset.types";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useExperienceStore } from "@/stores/useExperienceStore";

export const SIGNATURE_CAR_GLB_PATH = "/models/signature-car/car.glb";

interface CarModelProps {
  diagnostics: VehicleDiagnosticState;
  driftStateRef?: RefObject<DriftStateRef>;
  onRigReady?: (rig: VehicleRig) => void;
}

export function CarModel({ diagnostics, driftStateRef, onRigReady }: CarModelProps) {
  const reducedMotion = usePrefersReducedMotion();
  const setAssetStatus = useExperienceStore((s) => s.setAssetStatus);
  const rigRef = useRef<VehicleRig | null>(null);
  const lastDriftLightsRef = useRef<boolean | null>(null);

  const gltf = useGLTF(SIGNATURE_CAR_GLB_PATH, false, false, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }) as unknown as GLTF;

  const builtRig = useMemo(() => {
    const built = buildVehicleRig(gltf.scene);
    configureVehicleMaterials(built.root);
    return built;
  }, [gltf.scene]);

  useEffect(() => {
    rigRef.current = builtRig;
    setAssetStatus("ready");
    onRigReady?.(builtRig);
  }, [builtRig, onRigReady, setAssetStatus]);

  useEffect(() => {
    let active = true;
    applyGltfMaterialVariant(gltf, diagnostics.paintVariant).then(() => {
      if (active) {
        setVehicleLightsEmissive(
          builtRig.headlights,
          builtRig.taillights,
          diagnostics.headlightsOn
        );
      }
    });
    return () => {
      active = false;
    };
  }, [gltf, builtRig, diagnostics.paintVariant, diagnostics.headlightsOn]);

  useFrame((_, delta) => {
    const rig = rigRef.current;
    if (!rig) {
      return;
    }

    const drift = driftStateRef?.current;
    if (drift?.active) {
      applyVehicleWheelMotion(
        rig,
        "carconcept",
        drift.wheelRollRad,
        THREE.MathUtils.degToRad(drift.steerDeg)
      );
      if (lastDriftLightsRef.current !== drift.headlightsOn) {
        lastDriftLightsRef.current = drift.headlightsOn;
        setVehicleLightsEmissive(rig.headlights, rig.taillights, drift.headlightsOn);
      }
      return;
    }

    if (lastDriftLightsRef.current !== null) {
      lastDriftLightsRef.current = null;
      setVehicleLightsEmissive(rig.headlights, rig.taillights, diagnostics.headlightsOn);
    }

    const lerpAlpha = reducedMotion ? 1 : Math.min(1, delta * 6.5);

    // 1. Hood opening around hinge pivot (positive X opens hood upward on CarConcept)
    if (rig.hood) {
      const targetHoodX = diagnostics.hoodOpen ? 0.78 : 0;
      rig.hood.rotation.x = THREE.MathUtils.lerp(rig.hood.rotation.x, targetHoodX, lerpAlpha);
    }

    // 2. Doors opening around Z-up hinge pivots inside BodyUnderside
    if (rig.doors.left) {
      const targetLeftZ = diagnostics.doorsOpen ? -0.92 : 0;
      rig.doors.left.rotation.z = THREE.MathUtils.lerp(
        rig.doors.left.rotation.z,
        targetLeftZ,
        lerpAlpha
      );
    }
    if (rig.doors.right) {
      const targetRightZ = diagnostics.doorsOpen ? 0.92 : 0;
      rig.doors.right.rotation.z = THREE.MathUtils.lerp(
        rig.doors.right.rotation.z,
        targetRightZ,
        lerpAlpha
      );
    }

    // 3. Front wheel steering around Z-up vertical axis
    const targetSteerRad = THREE.MathUtils.degToRad(diagnostics.steerAngleDeg);
    for (const frontWheel of [rig.wheels.frontLeft, rig.wheels.frontRight]) {
      if (frontWheel?.steerPivot) {
        frontWheel.steerPivot.rotation.z = THREE.MathUtils.lerp(
          frontWheel.steerPivot.rotation.z,
          targetSteerRad,
          lerpAlpha
        );
      }
    }

    // 4. Wheel rolling around local axle X
    if (diagnostics.wheelsSpinning && !reducedMotion) {
      const spinDelta = delta * 3.8;
      for (const wheel of [
        rig.wheels.frontLeft,
        rig.wheels.frontRight,
        rig.wheels.rearLeft,
        rig.wheels.rearRight,
      ]) {
        if (wheel) {
          wheel.rollPivot.rotation.x += spinDelta;
        }
      }
    }
  });

  return <primitive object={builtRig.root} />;
}

useGLTF.preload(SIGNATURE_CAR_GLB_PATH, false, false, (loader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
});

"use client";

import type { RefObject } from "react";
import { Suspense, useEffect } from "react";
import type { DriftStateRef } from "@/animations/driftTimeline";
import { CanvasErrorBoundary } from "@/components/three/CanvasErrorBoundary";
import { PlaceholderChassis } from "@/components/three/PlaceholderChassis";
import { CarModel } from "@/components/three/vehicle/CarModel";
import { UsedCarModel } from "@/components/three/vehicle/UsedCarModel";
import type {
  VehicleDiagnosticState,
  VehicleRig,
} from "@/components/three/vehicle/vehicleAsset.types";
import { useExperienceStore } from "@/stores/useExperienceStore";

interface VehicleAssetProps {
  diagnostics: VehicleDiagnosticState;
  driftStateRef?: RefObject<DriftStateRef>;
  onRigReady?: (rig: VehicleRig) => void;
}

function VehicleFallbackProxy() {
  const setAssetStatus = useExperienceStore((s) => s.setAssetStatus);

  useEffect(() => {
    setAssetStatus("error", "Failed to load vehicle GLB; showing calibration proxy.");
  }, [setAssetStatus]);

  return <PlaceholderChassis />;
}

export function VehicleAsset({ diagnostics, driftStateRef, onRigReady }: VehicleAssetProps) {
  const setAssetStatus = useExperienceStore((s) => s.setAssetStatus);
  const activeVehicle = useExperienceStore((s) => s.activeVehicle);

  useEffect(() => {
    setAssetStatus("loading");
  }, [activeVehicle, setAssetStatus]);

  return (
    <CanvasErrorBoundary fallback={<VehicleFallbackProxy />}>
      <Suspense fallback={<PlaceholderChassis />}>
        {activeVehicle === "used-car" ? (
          <UsedCarModel
            diagnostics={diagnostics}
            driftStateRef={driftStateRef}
            onRigReady={onRigReady}
          />
        ) : (
          <CarModel
            diagnostics={diagnostics}
            driftStateRef={driftStateRef}
            onRigReady={onRigReady}
          />
        )}
      </Suspense>
    </CanvasErrorBoundary>
  );
}

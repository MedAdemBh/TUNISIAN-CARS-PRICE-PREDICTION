import * as THREE from "three";
import { beforeEach, describe, expect, it } from "vitest";
import { type DriftStateRef, resetMotionGroupToParked } from "@/animations/driftTimeline";
import { applyVehicleWheelMotion } from "@/components/three/vehicle/VehicleRig";
import type { VehicleRig } from "@/components/three/vehicle/vehicleAsset.types";
import { DEFAULT_VEHICLE_DIAGNOSTICS, useExperienceStore } from "@/stores/useExperienceStore";

function createMockWheelRig(): VehicleRig {
  const mkWheel = (steerable: boolean) => ({
    steerPivot: steerable ? new THREE.Group() : null,
    rollPivot: new THREE.Group(),
    sourceNode: new THREE.Group(),
  });
  return {
    root: new THREE.Group(),
    body: null,
    hood: null,
    engine: null,
    rearHatch: null,
    interior: null,
    steeringWheel: null,
    wheels: {
      frontLeft: mkWheel(true),
      frontRight: mkWheel(true),
      rearLeft: mkWheel(false),
      rearRight: mkWheel(false),
    },
    doors: { left: null, right: null },
    headlights: [],
    taillights: [],
    capabilities: {
      canRotateWheels: true,
      canSteerFrontWheels: true,
      canOpenHood: false,
      hasEngineBay: false,
      canOpenDoors: false,
      hasCockpit: false,
      canControlHeadlights: true,
    },
    missingExpectedNodes: [],
    boundingBox: { size: [1.8, 1.4, 4.0], center: [0, 0.7, 0] },
  };
}

describe("Phase F4 Drifting Entrance State & Vehicle-Independent Rig", () => {
  beforeEach(() => {
    useExperienceStore.setState({
      stage: "identity",
      activeVehicle: "used-car",
      cameraPreset: "exterior",
      activeField: null,
      autoRotate: false,
      cameraResetNonce: 0,
      isTransitioning: false,
      introPlaying: true,
      introCompleted: false,
      introSkipped: false,
      vehicleDiagnostics: DEFAULT_VEHICLE_DIAGNOSTICS,
    });
  });

  it("completes intro once and supports skipping", () => {
    expect(useExperienceStore.getState().introPlaying).toBe(true);
    expect(useExperienceStore.getState().introCompleted).toBe(false);

    useExperienceStore.getState().completeIntro();
    expect(useExperienceStore.getState().introPlaying).toBe(false);
    expect(useExperienceStore.getState().introCompleted).toBe(true);
    expect(useExperienceStore.getState().introSkipped).toBe(false);

    useExperienceStore.setState({ introPlaying: true, introCompleted: false, introSkipped: false });
    useExperienceStore.getState().skipIntro();
    expect(useExperienceStore.getState().introPlaying).toBe(false);
    expect(useExperienceStore.getState().introCompleted).toBe(true);
    expect(useExperienceStore.getState().introSkipped).toBe(true);
    expect(useExperienceStore.getState().cameraPreset).toBe("exterior");
  });

  it("interrupts intro cleanly if user selects a field or camera preset mid-drift", () => {
    useExperienceStore.getState().setActiveField("brand");
    const s1 = useExperienceStore.getState();
    expect(s1.introPlaying).toBe(false);
    expect(s1.introCompleted).toBe(true);
    expect(s1.introSkipped).toBe(true);
    expect(s1.activeField).toBe("brand");
    expect(s1.cameraPreset).toBe("brandEmblem");

    useExperienceStore.setState({ introPlaying: true, introCompleted: false, introSkipped: false });
    useExperienceStore.getState().setCameraPreset("engineBay");
    const s2 = useExperienceStore.getState();
    expect(s2.introPlaying).toBe(false);
    expect(s2.introCompleted).toBe(true);
    expect(s2.cameraPreset).toBe("engineBay");
  });

  it("applies wheel roll and countersteer on correct local axes per vehicle", () => {
    const usedRig = createMockWheelRig();
    applyVehicleWheelMotion(usedRig, "used-car", 12.5, -0.42);
    expect(usedRig.wheels.frontLeft?.rollPivot.rotation.z).toBeCloseTo(12.5);
    expect(usedRig.wheels.rearRight?.rollPivot.rotation.z).toBeCloseTo(12.5);
    expect(usedRig.wheels.frontLeft?.steerPivot?.rotation.y).toBeCloseTo(-0.42);

    const conceptRig = createMockWheelRig();
    applyVehicleWheelMotion(conceptRig, "carconcept", 12.5, -0.42);
    expect(conceptRig.wheels.frontLeft?.rollPivot.rotation.x).toBeCloseTo(12.5);
    expect(conceptRig.wheels.rearRight?.rollPivot.rotation.x).toBeCloseTo(12.5);
    expect(conceptRig.wheels.frontLeft?.steerPivot?.rotation.z).toBeCloseTo(-0.42);
  });

  it("resets motion group and drift state cleanly to parked pose", () => {
    const group = new THREE.Group();
    group.position.set(4.5, 0.2, -3.1);
    group.rotation.set(0.02, 0.44, 0.03);
    const driftState: DriftStateRef = {
      active: true,
      wheelRollRad: 20,
      steerDeg: -26,
      smokeIntensity: 0.75,
      headlightsOn: false,
    };

    resetMotionGroupToParked(group, driftState);
    expect(group.position.toArray()).toEqual([0, 0, 0]);
    expect(group.rotation.x).toBe(0);
    expect(group.rotation.y).toBe(0);
    expect(group.rotation.z).toBe(0);
    expect(driftState.active).toBe(false);
    expect(driftState.steerDeg).toBe(0);
    expect(driftState.smokeIntensity).toBe(0);
    expect(driftState.headlightsOn).toBe(true);
  });
});

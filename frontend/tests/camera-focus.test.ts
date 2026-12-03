import { beforeEach, describe, expect, it } from "vitest";
import { FIELD_DEFINITIONS } from "@/config/fields";
import {
  DEFAULT_VEHICLE_DIAGNOSTICS,
  useExperienceStore,
} from "@/stores/useExperienceStore";

describe("Context-aware camera focus & grouped rig state", () => {
  beforeEach(() => {
    useExperienceStore.setState({
      stage: "identity",
      cameraPreset: "exterior",
      activeField: null,
      autoRotate: false,
      cameraResetNonce: 0,
      isTransitioning: false,
      vehicleDiagnostics: DEFAULT_VEHICLE_DIAGNOSTICS,
    });
  });

  it("maps all 8 user-facing ML fields to camera presets", () => {
    expect(FIELD_DEFINITIONS).toHaveLength(8);
    const keys = FIELD_DEFINITIONS.map((f) => f.key);
    expect(keys).not.toContain("listing_id");
    expect(keys).not.toContain("price_tnd");
  });

  it("focuses front emblem on brand and returns to exterior when collapsed", () => {
    useExperienceStore.getState().setActiveField("brand");
    expect(useExperienceStore.getState().cameraPreset).toBe("brandEmblem");
    expect(useExperienceStore.getState().vehicleDiagnostics.hoodOpen).toBe(false);

    useExperienceStore.getState().setActiveField(null);
    expect(useExperienceStore.getState().cameraPreset).toBe("exterior");
  });

  it("keeps hood and doors closed for used-car while still focusing camera presets", () => {
    useExperienceStore.getState().setActiveVehicle("used-car");
    useExperienceStore.getState().setActiveField("fuel");
    expect(useExperienceStore.getState().cameraPreset).toBe("engineBay");
    expect(useExperienceStore.getState().vehicleDiagnostics.hoodOpen).toBe(false);
    expect(useExperienceStore.getState().vehicleDiagnostics.doorsOpen).toBe(false);
  });

  it("groups engine fields to keep hood open, and opens doors for cockpit fields on carconcept", () => {
    useExperienceStore.getState().setActiveVehicle("carconcept");
    useExperienceStore.getState().setActiveField("fuel");
    expect(useExperienceStore.getState().cameraPreset).toBe("engineBay");
    expect(useExperienceStore.getState().vehicleDiagnostics.hoodOpen).toBe(true);
    expect(useExperienceStore.getState().vehicleDiagnostics.doorsOpen).toBe(false);

    // Moving within engine group keeps hood open
    useExperienceStore.getState().setActiveField("engine_capacity");
    expect(useExperienceStore.getState().cameraPreset).toBe("engineDetail");
    expect(useExperienceStore.getState().vehicleDiagnostics.hoodOpen).toBe(true);

    // Moving to cockpit closes hood and opens doors
    useExperienceStore.getState().setActiveField("mileage_km");
    expect(useExperienceStore.getState().cameraPreset).toBe("cockpit");
    expect(useExperienceStore.getState().vehicleDiagnostics.hoodOpen).toBe(false);
    expect(useExperienceStore.getState().vehicleDiagnostics.doorsOpen).toBe(true);

    // Resetting camera closes doors and clears activeField
    useExperienceStore.getState().resetCamera();
    expect(useExperienceStore.getState().activeField).toBeNull();
    expect(useExperienceStore.getState().cameraPreset).toBe("exterior");
    expect(useExperienceStore.getState().vehicleDiagnostics.doorsOpen).toBe(false);
  });
});

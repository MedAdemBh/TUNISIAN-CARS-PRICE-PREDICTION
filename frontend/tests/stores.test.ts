import { beforeEach, describe, expect, it } from "vitest";
import { useExperienceStore } from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";

describe("useVehicleStore", () => {
  beforeEach(() => {
    useVehicleStore.getState().resetConfiguration();
  });

  it("persists fields across updates and resets cleanly", () => {
    const store = useVehicleStore.getState();
    store.setField("brand", "Volkswagen");
    store.patchConfiguration({ model: "Golf", year: 2020, mileage_km: 85000 });

    const config = useVehicleStore.getState().configuration;
    expect(config.brand).toBe("Volkswagen");
    expect(config.model).toBe("Golf");
    expect(config.year).toBe(2020);
    expect(config.mileage_km).toBe(85000);

    useVehicleStore.getState().resetConfiguration();
    expect(useVehicleStore.getState().configuration.brand).toBeNull();
  });
});

describe("useExperienceStore", () => {
  beforeEach(() => {
    useExperienceStore.setState({
      stage: "intro",
      cameraPreset: "exterior",
      isTransitioning: false,
      introSkipped: false,
      graphicsQuality: "high",
      soundMuted: true,
      reducedMotionOverride: null,
      simplified2DMode: false,
      locale: "en",
      webglStatus: "checking",
      assetStatus: "placeholder",
      assetError: null,
      valuationStatus: "idle",
    });
  });

  it("syncs default camera preset when changing stages and avoids duplicate transitions", () => {
    useExperienceStore.getState().setStage("engine");
    expect(useExperienceStore.getState().stage).toBe("engine");
    expect(useExperienceStore.getState().cameraPreset).toBe("engineBay");

    // Switching camera manually then calling setStage with same stage should be a no-op
    useExperienceStore.getState().setCameraPreset("brandEmblem");
    useExperienceStore.getState().setStage("engine");
    expect(useExperienceStore.getState().cameraPreset).toBe("brandEmblem");
  });

  it("supports backward navigation while preserving vehicle configuration", () => {
    useVehicleStore.getState().setField("brand", "Kia");
    useExperienceStore.getState().setStage("cockpit");
    useExperienceStore.getState().setStage("identity");

    expect(useExperienceStore.getState().stage).toBe("identity");
    expect(useVehicleStore.getState().configuration.brand).toBe("Kia");
  });
});

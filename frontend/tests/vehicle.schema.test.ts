import { describe, expect, it } from "vitest";
import {
  createEmptyVehicleConfiguration,
  validateVehicleConfiguration,
} from "@/schemas/vehicle.schema";

describe("vehicleConfigurationSchema", () => {
  it("accepts an empty nullable configuration so unknown fields are allowed", () => {
    const empty = createEmptyVehicleConfiguration();
    const result = validateVehicleConfiguration(empty);
    expect(result.success).toBe(true);
  });

  it("accepts a valid partial configuration", () => {
    const result = validateVehicleConfiguration({
      ...createEmptyVehicleConfiguration(),
      brand: "Hyundai",
      model: "I 20",
      year: 2021,
      mileage_km: 68000,
      fuel: "Essence",
      transmission: "Manuelle",
      horsepower_cv: 5,
      engine_capacity: "1.2L",
    });
    expect(result.success).toBe(true);
  });

  it("rejects out-of-range values, unsupported categories, and empty trimmed strings", () => {
    const result = validateVehicleConfiguration({
      ...createEmptyVehicleConfiguration(),
      brand: "   ",
      year: 1950,
      mileage_km: -100,
      horsepower_cv: 0,
      engine_capacity: "99.0L",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain("brand");
      expect(fields).toContain("year");
      expect(fields).toContain("mileage_km");
      expect(fields).toContain("horsepower_cv");
      expect(fields).toContain("engine_capacity");
    }
  });
});

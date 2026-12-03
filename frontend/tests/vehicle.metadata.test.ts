import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as predictPost } from "@/app/api/predict/route";
import { GET as metadataGet } from "@/app/api/vehicle-metadata/route";
import { POST as validatePost } from "@/app/api/vehicle-validate/route";
import {
  applyDependentFieldChange,
  queryDependentMetadata,
  validateVehicleSubmission,
} from "@/lib/vehicleMetadata";
import { createEmptyVehicleConfiguration } from "@/schemas/vehicle.schema";

describe("Dataset-Driven Vehicle Metadata & Dependent Validation", () => {
  it("filters models by brand and years by brand+model", () => {
    const vwMeta = queryDependentMetadata({ brand: "Volkswagen" });
    expect(vwMeta.options.models).toContain("Golf");
    expect(vwMeta.options.models).toContain("Polo");
    expect(vwMeta.options.models).not.toContain("Clio");

    const golfMeta = queryDependentMetadata({ brand: "Volkswagen", model: "Golf" });
    expect(golfMeta.options.years.length).toBeGreaterThan(0);
    expect(golfMeta.options.fuels.length).toBeGreaterThan(0);
    expect(golfMeta.options.transmissions.length).toBeGreaterThan(0);
  });

  it("resets only incompatible downstream fields when parent changes", () => {
    const base = {
      ...createEmptyVehicleConfiguration(),
      brand: "Volkswagen",
      model: "Golf",
      year: 2019,
      mileage_km: 95000,
      fuel: "Essence",
      transmission: "Manuelle",
      horsepower_cv: 6,
      engine_capacity: "1.2L",
    };

    // Changing brand to Renault invalidates Golf, so downstream fields reset, while mileage stays
    const res = applyDependentFieldChange(base, "brand", "Renault");
    expect(res.next.brand).toBe("Renault");
    expect(res.next.model).toBeNull();
    expect(res.next.year).toBeNull();
    expect(res.next.mileage_km).toBe(95000);
    expect(res.resetFields).toContain("model");
  });

  it("auto-selects downstream option when only one compatible choice remains", () => {
    const empty = createEmptyVehicleConfiguration();
    const meta = queryDependentMetadata({});
    // Find a brand with exactly 1 model in the dataset
    const singleModelBrand = meta.options.brands.find(
      (b) => queryDependentMetadata({ brand: b }).options.models.length === 1
    );
    expect(singleModelBrand).toBeDefined();
    if (singleModelBrand) {
      const res = applyDependentFieldChange(empty, "brand", singleModelBrand);
      expect(res.next.model).not.toBeNull();
      expect(res.autoSelected).toContain("model");
    }
  });

  it("distinguishes physically impossible inputs from dataset-absent trims", () => {
    // Physically impossible values
    const invalid = validateVehicleSubmission({
      brand: "Volkswagen",
      model: "Golf",
      year: 1940,
      mileage_km: -50,
      fuel: "Essence",
      transmission: "Manuelle",
      horsepower_cv: 120,
      engine_capacity: "1.6L",
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.complete).toBe(false);
    expect(invalid.errors.year).toBeDefined();
    expect(invalid.errors.mileage_km).toBeDefined();
    expect(invalid.errors.horsepower_cv).toBeDefined();

    // Physically valid configuration not present in the 3,500-row sample
    const absentButValid = validateVehicleSubmission({
      brand: "Volkswagen",
      model: "Golf",
      year: 1985,
      mileage_km: 240000,
      fuel: "Electrique",
      transmission: "Automatique",
      horsepower_cv: 25,
      engine_capacity: ">4.0L",
    });
    expect(absentButValid.valid).toBe(true);
    expect(absentButValid.complete).toBe(true);
    expect(absentButValid.isObservedInDataset).toBe(false);
    expect(absentButValid.datasetNotice).toContain("not observed");
  });

  it("serves metadata, validation, and predict compatibility via API route handlers", async () => {
    const metaReq = new NextRequest(
      "http://localhost:3000/api/vehicle-metadata?brand=Peugeot&model=208"
    );
    const metaRes = metadataGet(metaReq);
    expect(metaRes.status).toBe(200);
    const metaBody = (await metaRes.json()) as { options: { years: number[] } };
    expect(metaBody.options.years.length).toBeGreaterThan(0);

    const valReq = new NextRequest("http://localhost:3000/api/vehicle-validate", {
      method: "POST",
      body: JSON.stringify({
        brand: "Peugeot",
        model: "208",
        year: 2020,
        mileage_km: 65000,
        fuel: "Essence",
        transmission: "Manuelle",
        horsepower_cv: 5,
        engine_capacity: "1.2L",
      }),
    });
    const valRes = await validatePost(valReq);
    expect(valRes.status).toBe(200);
    const valBody = (await valRes.json()) as { valid: boolean; complete: boolean };
    expect(valBody.valid).toBe(true);
    expect(valBody.complete).toBe(true);

    // Incomplete payload returns 422 on /api/predict
    const incompletePredict = new NextRequest("http://localhost:3000/api/predict", {
      method: "POST",
      body: JSON.stringify({ brand: "Peugeot" }),
    });
    const incompleteRes = await predictPost(incompletePredict);
    expect(incompleteRes.status).toBe(422);

    // Valid complete payload returns 503 model_pending with validatedFeatures incl. cc
    const validPredict = new NextRequest("http://localhost:3000/api/predict", {
      method: "POST",
      body: JSON.stringify({
        brand: "Peugeot",
        model: "208",
        year: 2020,
        mileage_km: 65000,
        fuel: "Essence",
        transmission: "Manuelle",
        horsepower_cv: 5,
        engine_capacity: "1.2L",
      }),
    });
    const validPredictRes = await predictPost(validPredict);
    expect(validPredictRes.status).toBe(503);
    const predictBody = (await validPredictRes.json()) as {
      status: string;
      validatedFeatures: { engine_capacity_cc: number };
    };
    expect(predictBody.status).toBe("model_pending");
    expect(predictBody.validatedFeatures.engine_capacity_cc).toBe(1200);
  });
});

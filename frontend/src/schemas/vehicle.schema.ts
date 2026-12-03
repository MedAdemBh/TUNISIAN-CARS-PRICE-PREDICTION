import { z } from "zod";
import metadataJson from "@/data/vehicle-metadata.json";
import type { VehicleConfiguration } from "@/types/vehicle";

const { bounds, fuels, transmissions, engineCapacities } = metadataJson;

const VALID_FUELS = new Set<string>(fuels);
const VALID_TRANSMISSIONS = new Set<string>(transmissions);
const VALID_CAPACITIES = new Set<string>(engineCapacities.map((c) => c.raw));

const optionalTrimmedString = z
  .string()
  .trim()
  .min(1, "Value cannot be empty")
  .max(80, "Value exceeds maximum length")
  .nullable();

export const vehicleConfigurationSchema = z.object({
  brand: optionalTrimmedString,
  model: optionalTrimmedString,
  year: z
    .number()
    .int("Year must be a whole number")
    .min(bounds.year.min, `Year must be ${bounds.year.min} or later`)
    .max(bounds.year.max, `Year cannot exceed ${bounds.year.max}`)
    .nullable(),
  mileage_km: z
    .number()
    .min(bounds.mileage_km.min, "Mileage cannot be negative")
    .max(
      bounds.mileage_km.max,
      `Mileage cannot exceed ${bounds.mileage_km.max.toLocaleString("en-US")} km`
    )
    .nullable(),
  fuel: optionalTrimmedString.refine(
    (v) => v === null || VALID_FUELS.has(v),
    "Unsupported fuel type"
  ),
  transmission: optionalTrimmedString.refine(
    (v) => v === null || VALID_TRANSMISSIONS.has(v),
    "Unsupported transmission type"
  ),
  horsepower_cv: z
    .number()
    .int("Fiscal horsepower (CV) must be a whole number")
    .min(bounds.horsepower_cv.min, `Fiscal horsepower must be at least ${bounds.horsepower_cv.min} CV`)
    .max(bounds.horsepower_cv.max, `Fiscal horsepower cannot exceed ${bounds.horsepower_cv.max} CV`)
    .nullable(),
  engine_capacity: optionalTrimmedString.refine(
    (v) => v === null || VALID_CAPACITIES.has(v),
    "Unsupported engine capacity"
  ),
});

export const completeVehicleConfigurationSchema = z.object({
  brand: z.string().trim().min(1, "Brand is required").max(80),
  model: z.string().trim().min(1, "Model is required").max(80),
  year: z
    .number({ error: "Year is required" })
    .int("Year must be a whole number")
    .min(bounds.year.min, `Year must be ${bounds.year.min} or later`)
    .max(bounds.year.max, `Year cannot exceed ${bounds.year.max}`),
  mileage_km: z
    .number({ error: "Mileage is required" })
    .min(bounds.mileage_km.min, "Mileage cannot be negative")
    .max(
      bounds.mileage_km.max,
      `Mileage cannot exceed ${bounds.mileage_km.max.toLocaleString("en-US")} km`
    ),
  fuel: z
    .string({ error: "Fuel type is required" })
    .trim()
    .refine((v) => VALID_FUELS.has(v), "Unsupported fuel type"),
  transmission: z
    .string({ error: "Transmission is required" })
    .trim()
    .refine((v) => VALID_TRANSMISSIONS.has(v), "Unsupported transmission type"),
  horsepower_cv: z
    .number({ error: "Fiscal horsepower is required" })
    .int("Fiscal horsepower (CV) must be a whole number")
    .min(bounds.horsepower_cv.min, `Fiscal horsepower must be at least ${bounds.horsepower_cv.min} CV`)
    .max(bounds.horsepower_cv.max, `Fiscal horsepower cannot exceed ${bounds.horsepower_cv.max} CV`),
  engine_capacity: z
    .string({ error: "Engine capacity is required" })
    .trim()
    .refine((v) => VALID_CAPACITIES.has(v), "Unsupported engine capacity"),
});

export type ValidatedVehicleConfiguration = z.infer<typeof vehicleConfigurationSchema>;

export function createEmptyVehicleConfiguration(): VehicleConfiguration {
  return {
    brand: null,
    model: null,
    year: null,
    mileage_km: null,
    fuel: null,
    transmission: null,
    horsepower_cv: null,
    engine_capacity: null,
  };
}

export function validateVehicleConfiguration(input: unknown) {
  return vehicleConfigurationSchema.safeParse(input);
}

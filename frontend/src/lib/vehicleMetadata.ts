import metadataJson from "@/data/vehicle-metadata.json";
import {
  completeVehicleConfigurationSchema,
  vehicleConfigurationSchema,
} from "@/schemas/vehicle.schema";
import type { VehicleConfiguration, VehicleFieldKey } from "@/types/vehicle";

export interface EngineCapacityOption {
  raw: string;
  cc: number;
  label: string;
}

export interface DependentMetadataOptions {
  brands: string[];
  models: string[];
  years: number[];
  fuels: string[];
  transmissions: string[];
  horsepowers: number[];
  engineCapacities: EngineCapacityOption[];
}

export interface MetadataQueryResult {
  options: DependentMetadataOptions;
  bounds: typeof metadataJson.bounds;
  matchingConfigurations: number;
  totalListingsAnalyzed: number;
  isObservedInDataset: boolean;
}

export interface ValidationIssue {
  field: VehicleFieldKey;
  message: string;
  kind: "error" | "warning";
}

export interface VehicleValidationResult {
  valid: boolean;
  complete: boolean;
  isObservedInDataset: boolean;
  datasetNotice: string | null;
  errors: Partial<Record<VehicleFieldKey, string>>;
  warnings: Partial<Record<VehicleFieldKey, string>>;
}

type RawTuple = [
  number, // brandIdx
  number, // modelIdx
  number | null, // year
  number | null, // fuelIdx
  number | null, // transIdx
  number | null, // horsepower_cv
  number | null, // capIdx
];

const TUPLES = metadataJson.tuples as RawTuple[];
const BRAND_TO_IDX = new Map(metadataJson.brands.map((b, i) => [b, i]));
const MODEL_TO_IDX = new Map(metadataJson.models.map((m, i) => [m, i]));
const FUEL_TO_IDX = new Map(metadataJson.fuels.map((f, i) => [f, i]));
const TRANS_TO_IDX = new Map(metadataJson.transmissions.map((t, i) => [t, i]));
const CAP_TO_IDX = new Map(metadataJson.engineCapacities.map((c, i) => [c.raw, i]));

export function getEngineCapacityOption(raw: string | null): EngineCapacityOption | null {
  if (!raw) return null;
  const idx = CAP_TO_IDX.get(raw);
  return idx !== undefined ? (metadataJson.engineCapacities[idx] ?? null) : null;
}

function filterTuples(partial: Partial<VehicleConfiguration>): RawTuple[] {
  const bIdx = partial.brand ? BRAND_TO_IDX.get(partial.brand) : undefined;
  const mIdx = partial.model ? MODEL_TO_IDX.get(partial.model) : undefined;
  const fIdx = partial.fuel ? FUEL_TO_IDX.get(partial.fuel) : undefined;
  const tIdx = partial.transmission ? TRANS_TO_IDX.get(partial.transmission) : undefined;
  const cIdx = partial.engine_capacity ? CAP_TO_IDX.get(partial.engine_capacity) : undefined;

  if (partial.brand && bIdx === undefined) return [];
  if (partial.model && mIdx === undefined) return [];
  if (partial.fuel && fIdx === undefined) return [];
  if (partial.transmission && tIdx === undefined) return [];
  if (partial.engine_capacity && cIdx === undefined) return [];

  return TUPLES.filter((t) => {
    if (bIdx !== undefined && t[0] !== bIdx) return false;
    if (mIdx !== undefined && t[1] !== mIdx) return false;
    if (partial.year != null && t[2] !== partial.year) return false;
    if (fIdx !== undefined && t[3] !== fIdx) return false;
    if (tIdx !== undefined && t[4] !== tIdx) return false;
    if (partial.horsepower_cv != null && t[5] !== partial.horsepower_cv) {
      return false;
    }
    if (cIdx !== undefined && t[6] !== cIdx) return false;
    return true;
  });
}

function uniqueSortedNumbers(values: Iterable<number>, desc = false): number[] {
  const arr = Array.from(new Set(values));
  return arr.sort((a, b) => (desc ? b - a : a - b));
}

/**
 * Progressive dependent option lookup backed by the 3,500-listing Tayara dataset.
 * Hierarchy: brand -> model -> year -> fuel -> transmission -> horsepower_cv -> engine_capacity
 */
export function queryDependentMetadata(
  selection: Partial<VehicleConfiguration>
): MetadataQueryResult {
  const brandTuples = selection.brand ? filterTuples({ brand: selection.brand }) : TUPLES;
  const modelTuples =
    selection.brand && selection.model
      ? filterTuples({ brand: selection.brand, model: selection.model })
      : brandTuples;
  const yearTuples =
    selection.brand && selection.model && selection.year != null
      ? filterTuples({
          brand: selection.brand,
          model: selection.model,
          year: selection.year,
        })
      : modelTuples;
  const fuelTuples = selection.fuel
    ? filterTuples({
        brand: selection.brand,
        model: selection.model,
        year: selection.year,
        fuel: selection.fuel,
      })
    : yearTuples;
  const transTuples = selection.transmission
    ? filterTuples({
        brand: selection.brand,
        model: selection.model,
        year: selection.year,
        fuel: selection.fuel,
        transmission: selection.transmission,
      })
    : fuelTuples;
  const hpTuples =
    selection.horsepower_cv != null
      ? filterTuples({
          brand: selection.brand,
          model: selection.model,
          year: selection.year,
          fuel: selection.fuel,
          transmission: selection.transmission,
          horsepower_cv: selection.horsepower_cv,
        })
      : transTuples;

  const models = selection.brand
    ? Array.from(
        new Set(
          brandTuples
            .map((t) => metadataJson.models[t[1]])
            .filter((v): v is string => v !== undefined)
        )
      ).sort((a, b) => a.localeCompare(b))
    : [];

  const years =
    selection.brand && selection.model
      ? uniqueSortedNumbers(
          modelTuples.map((t) => t[2]).filter((y): y is number => y !== null),
          true
        )
      : [];

  const fuels =
    selection.brand && selection.model
      ? Array.from(
          new Set(
            yearTuples
              .map((t) => t[3])
              .filter((i): i is number => i !== null)
              .map((i) => metadataJson.fuels[i])
              .filter((v): v is string => v !== undefined)
          )
        ).sort((a, b) => a.localeCompare(b))
      : [];

  const transmissions =
    selection.brand && selection.model
      ? Array.from(
          new Set(
            fuelTuples
              .map((t) => t[4])
              .filter((i): i is number => i !== null)
              .map((i) => metadataJson.transmissions[i])
              .filter((v): v is string => v !== undefined)
          )
        ).sort((a, b) => a.localeCompare(b))
      : [];

  const horsepowers =
    selection.brand && selection.model
      ? uniqueSortedNumbers(
          transTuples.map((t) => t[5]).filter((cv): cv is number => cv !== null),
          false
        )
      : [];

  const capIndices =
    selection.brand && selection.model
      ? uniqueSortedNumbers(
          hpTuples.map((t) => t[6]).filter((i): i is number => i !== null),
          false
        )
      : [];

  const engineCapacities = capIndices
    .map((i) => metadataJson.engineCapacities[i])
    .filter((c): c is EngineCapacityOption => c !== undefined);

  const exactMatches = filterTuples(selection);

  return {
    options: {
      brands: metadataJson.brands,
      models,
      years,
      fuels,
      transmissions,
      horsepowers,
      engineCapacities,
    },
    bounds: metadataJson.bounds,
    matchingConfigurations: exactMatches.length,
    totalListingsAnalyzed: metadataJson.totalListingsAnalyzed,
    isObservedInDataset: exactMatches.length > 0,
  };
}

const DEPENDENCY_ORDER: VehicleFieldKey[] = [
  "brand",
  "model",
  "year",
  "fuel",
  "transmission",
  "horsepower_cv",
  "engine_capacity",
];

/**
 * Updates a parent field, resets ONLY downstream selections that are no longer
 * compatible with the remaining options, and auto-selects when a single option remains.
 */
export function applyDependentFieldChange<K extends VehicleFieldKey>(
  current: VehicleConfiguration,
  field: K,
  value: VehicleConfiguration[K]
): {
  next: VehicleConfiguration;
  autoSelected: VehicleFieldKey[];
  resetFields: VehicleFieldKey[];
} {
  const next: VehicleConfiguration = {
    ...current,
    [field]: value,
  };
  const autoSelected: VehicleFieldKey[] = [];
  const resetFields: VehicleFieldKey[] = [];

  const startIdx = DEPENDENCY_ORDER.indexOf(field);
  if (startIdx === -1) {
    return { next, autoSelected, resetFields };
  }

  for (let i = startIdx + 1; i < DEPENDENCY_ORDER.length; i++) {
    const child = DEPENDENCY_ORDER[i];
    const meta = queryDependentMetadata(next);

    if (child === "model") {
      if (!next.brand) {
        if (next.model !== null) resetFields.push("model");
        next.model = null;
      } else if (next.model && !meta.options.models.includes(next.model)) {
        resetFields.push("model");
        next.model = null;
      }
      if (next.brand && next.model === null && meta.options.models.length === 1) {
        const onlyModel = meta.options.models[0];
        if (onlyModel !== undefined) {
          next.model = onlyModel;
          autoSelected.push("model");
        }
      }
    } else if (child === "year") {
      if (!next.model) {
        if (next.year !== null) resetFields.push("year");
        next.year = null;
      } else if (
        next.year !== null &&
        meta.options.years.length > 0 &&
        !meta.options.years.includes(next.year)
      ) {
        resetFields.push("year");
        next.year = null;
      }
      if (next.model && next.year === null && meta.options.years.length === 1) {
        const onlyYear = meta.options.years[0];
        if (onlyYear !== undefined) {
          next.year = onlyYear;
          autoSelected.push("year");
        }
      }
    } else if (child === "fuel") {
      if (!next.model) {
        if (next.fuel !== null) resetFields.push("fuel");
        next.fuel = null;
      } else if (
        next.fuel &&
        meta.options.fuels.length > 0 &&
        !meta.options.fuels.includes(next.fuel)
      ) {
        resetFields.push("fuel");
        next.fuel = null;
      }
      if (next.model && next.year !== null && next.fuel === null && meta.options.fuels.length === 1) {
        const onlyFuel = meta.options.fuels[0];
        if (onlyFuel !== undefined) {
          next.fuel = onlyFuel;
          autoSelected.push("fuel");
        }
      }
    } else if (child === "transmission") {
      if (!next.model) {
        if (next.transmission !== null) resetFields.push("transmission");
        next.transmission = null;
      } else if (
        next.transmission &&
        meta.options.transmissions.length > 0 &&
        !meta.options.transmissions.includes(next.transmission)
      ) {
        resetFields.push("transmission");
        next.transmission = null;
      }
      if (
        next.model &&
        next.fuel !== null &&
        next.transmission === null &&
        meta.options.transmissions.length === 1
      ) {
        const onlyTrans = meta.options.transmissions[0];
        if (onlyTrans !== undefined) {
          next.transmission = onlyTrans;
          autoSelected.push("transmission");
        }
      }
    } else if (child === "horsepower_cv") {
      if (!next.model) {
        if (next.horsepower_cv !== null) resetFields.push("horsepower_cv");
        next.horsepower_cv = null;
      } else if (
        next.horsepower_cv !== null &&
        meta.options.horsepowers.length > 0 &&
        !meta.options.horsepowers.includes(next.horsepower_cv)
      ) {
        resetFields.push("horsepower_cv");
        next.horsepower_cv = null;
      }
      if (
        next.model &&
        next.transmission !== null &&
        next.horsepower_cv === null &&
        meta.options.horsepowers.length === 1
      ) {
        const onlyHp = meta.options.horsepowers[0];
        if (onlyHp !== undefined) {
          next.horsepower_cv = onlyHp;
          autoSelected.push("horsepower_cv");
        }
      }
    } else if (child === "engine_capacity") {
      if (!next.model) {
        if (next.engine_capacity !== null) resetFields.push("engine_capacity");
        next.engine_capacity = null;
      } else if (
        next.engine_capacity &&
        meta.options.engineCapacities.length > 0 &&
        !meta.options.engineCapacities.some((c) => c.raw === next.engine_capacity)
      ) {
        resetFields.push("engine_capacity");
        next.engine_capacity = null;
      }
      if (
        next.model &&
        next.horsepower_cv !== null &&
        next.engine_capacity === null &&
        meta.options.engineCapacities.length === 1
      ) {
        const onlyCap = meta.options.engineCapacities[0];
        if (onlyCap !== undefined) {
          next.engine_capacity = onlyCap.raw;
          autoSelected.push("engine_capacity");
        }
      }
    }
  }

  return { next, autoSelected, resetFields };
}

/**
 * Validates both physical/schema bounds and dataset compatibility.
 * Distinguishes between physically impossible inputs (errors) and
 * configurations simply absent from the 3,500-listing sample (datasetNotice).
 */
export function validateVehicleSubmission(
  config: VehicleConfiguration
): VehicleValidationResult {
  const errors: Partial<Record<VehicleFieldKey, string>> = {};
  const warnings: Partial<Record<VehicleFieldKey, string>> = {};

  const partialResult = vehicleConfigurationSchema.safeParse(config);
  if (!partialResult.success) {
    for (const issue of partialResult.error.issues) {
      const key = issue.path[0] as VehicleFieldKey | undefined;
      if (key && !errors[key]) {
        errors[key] = issue.message;
      }
    }
  }

  // Soft shorthand mileage check (common in Tunisian listings: e.g. 160 instead of 160,000)
  const currentYear = new Date().getFullYear();
  if (
    config.mileage_km !== null &&
    config.mileage_km > 0 &&
    config.mileage_km < metadataJson.bounds.mileage_km.softLowThreshold &&
    config.year !== null &&
    config.year < currentYear - 1
  ) {
    warnings.mileage_km =
      "Under 1,000 km for an older year — confirm you did not enter thousands (e.g. 160 instead of 160,000 km).";
  }

  const completeResult = completeVehicleConfigurationSchema.safeParse(config);
  const complete = completeResult.success && Object.keys(errors).length === 0;

  let isObservedInDataset = true;
  let datasetNotice: string | null = null;

  if (config.brand && config.model) {
    const exactMatches = filterTuples(config);
    isObservedInDataset = exactMatches.length > 0;
    if (!isObservedInDataset) {
      datasetNotice =
        "This exact trim combination was not observed in our 3,500-listing sample; it may still exist, though model confidence will be lower.";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    complete,
    isObservedInDataset,
    datasetNotice,
    errors,
    warnings,
  };
}

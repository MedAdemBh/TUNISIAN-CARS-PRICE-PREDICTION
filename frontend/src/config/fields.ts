import type { CameraPresetId, VehicleFieldKey } from "@/types/vehicle";

export type FieldInteractionGroup =
  | "brand"
  | "exterior"
  | "side"
  | "cockpit"
  | "engine";

export type FieldGroupId = "identity" | "powertrain";

export interface FieldDefinition {
  key: VehicleFieldKey;
  groupSection: FieldGroupId;
  label: string;
  placeholder: string;
  unit?: string;
  cameraPreset: CameraPresetId;
  interactionGroup: FieldInteractionGroup;
}

/**
 * Exact 8 ML vehicle input fields aligned with data/raw/used_cars_raw.csv
 * and data/raw/data_dictionary.md.
 */
export const FIELD_DEFINITIONS: readonly FieldDefinition[] = [
  // Group 1 — Vehicle identity & usage
  {
    key: "brand",
    groupSection: "identity",
    label: "Brand",
    placeholder: "Search brand",
    cameraPreset: "brandEmblem",
    interactionGroup: "brand",
  },
  {
    key: "model",
    groupSection: "identity",
    label: "Model",
    placeholder: "Search model",
    cameraPreset: "exterior",
    interactionGroup: "exterior",
  },
  {
    key: "year",
    groupSection: "identity",
    label: "Year",
    placeholder: "Select year",
    cameraPreset: "sideProfile",
    interactionGroup: "side",
  },
  {
    key: "mileage_km",
    groupSection: "identity",
    label: "Mileage (km)",
    placeholder: "e.g. 120,000",
    unit: "km",
    cameraPreset: "cockpit",
    interactionGroup: "cockpit",
  },

  // Group 2 — Powertrain & specifications
  {
    key: "fuel",
    groupSection: "powertrain",
    label: "Fuel type",
    placeholder: "Select fuel type",
    cameraPreset: "engineBay",
    interactionGroup: "engine",
  },
  {
    key: "transmission",
    groupSection: "powertrain",
    label: "Transmission",
    placeholder: "Select transmission",
    cameraPreset: "transmission",
    interactionGroup: "cockpit",
  },
  {
    key: "horsepower_cv",
    groupSection: "powertrain",
    label: "Fiscal Horsepower (CV)",
    placeholder: "Select CV",
    unit: "CV",
    cameraPreset: "engineBay",
    interactionGroup: "engine",
  },
  {
    key: "engine_capacity",
    groupSection: "powertrain",
    label: "Engine Capacity (cc)",
    placeholder: "Select capacity",
    unit: "cc",
    cameraPreset: "engineDetail",
    interactionGroup: "engine",
  },
] as const;

export const IDENTITY_FIELDS = FIELD_DEFINITIONS.filter((f) => f.groupSection === "identity");
export const POWERTRAIN_FIELDS = FIELD_DEFINITIONS.filter((f) => f.groupSection === "powertrain");
export const FIELD_BY_KEY = new Map<VehicleFieldKey, FieldDefinition>(
  FIELD_DEFINITIONS.map((f) => [f.key, f])
);

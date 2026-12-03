/**
 * Core domain types for Tunisian Automotive Intelligence.
 *
 * Strictly models user-facing ML input fields from data/raw/data_dictionary.md.
 * Internal audit/target fields (listing_id, source, collection_date, title, price_tnd)
 * are intentionally excluded from user input models.
 */

export interface VehicleConfiguration {
  brand: string | null;
  model: string | null;
  year: number | null;
  mileage_km: number | null;
  fuel: string | null;
  transmission: string | null;
  horsepower_cv: number | null;
  /** Canonical dataset displacement bucket (e.g. "1.2L", "1.6L", "<1.0L", ">4.0L"), paired with cc in UI/API. */
  engine_capacity: string | null;
}

export type VehicleFieldKey = keyof VehicleConfiguration;

export type ExperienceStage =
  | "intro"
  | "identity"
  | "engine"
  | "cockpit"
  | "inspection"
  | "valuation";

export type CameraPresetId =
  | "intro"
  | "exterior"
  | "brandEmblem"
  | "sideProfile"
  | "engineBay"
  | "engineDetail"
  | "cockpit"
  | "transmission"
  | "rearPlate"
  | "valuation";

export type GraphicsQuality = "low" | "medium" | "high";

export type WebGLStatus = "checking" | "ready" | "unavailable" | "error";

export type AssetLoadStatus = "placeholder" | "idle" | "loading" | "ready" | "error";

export type ValuationStatus = "idle" | "loading" | "success" | "error";

export interface ValuationPrediction {
  estimatedPriceTnd: number;
  currency: "TND";
  /** Clearly indicates whether the result comes from a mock adapter or trained ML API. */
  isMock: boolean;
  modelVersion: string;
  /** Only populated if the future ML backend provides a statistically valid interval. */
  predictionIntervalTnd?: {
    low: number;
    high: number;
  };
  generatedAt: string;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

import type { ValuationPrediction, VehicleConfiguration } from "@/types/vehicle";

/**
 * Future FastAPI-compatible service contract for ML valuation.
 *
 * Planned endpoint: POST /api/predict
 * Note: F1 defines the typed contract only. Mock and real ML adapters are
 * intentionally deferred to F9 / backend integration phases.
 */

export const PREDICT_ENDPOINT_PATH = "/api/predict";

export interface ValuationRequestPayload {
  vehicle: VehicleConfiguration;
  locale: "en" | "fr" | "ar";
}

export interface ValuationService {
  predictPrice(payload: ValuationRequestPayload): Promise<ValuationPrediction>;
}

export class ValuationServiceUnavailableError extends Error {
  constructor(message = "Valuation service is not active in Phase F1.") {
    super(message);
    this.name = "ValuationServiceUnavailableError";
  }
}

export const foundationValuationService: ValuationService = {
  async predictPrice(): Promise<ValuationPrediction> {
    throw new ValuationServiceUnavailableError(
      "Valuation service is intentionally stubbed in Phase F1 (Foundation)."
    );
  },
};

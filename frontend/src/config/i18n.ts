/**
 * Localization architecture foundation.
 * English is active for F3. Structure is prepared for future French (fr) and Arabic (ar, RTL) support.
 */
export type Locale = "en" | "fr" | "ar";

export interface LocaleConfig {
  code: Locale;
  label: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LOCALES: Record<Locale, LocaleConfig> = {
  en: { code: "en", label: "EN", dir: "ltr" },
  fr: { code: "fr", label: "FR", dir: "ltr" },
  ar: { code: "ar", label: "AR", dir: "rtl" },
};

export interface Dictionary {
  platformWordmark: string;
  pageTitle: string;
  pageSubtitle: string;
  estimatedValueLabel: string;
  valuationPendingNote: string;
  showcaseDisclaimer: string;
  leftPanelTitle: string;
  rightPanelTitle: string;
  resetLabel: string;
  rotate360Label: string;
  resetCameraLabel: string;
  estimateCtaLabel: string;
  estimatePendingHint: string;
  noVehicleSelected: string;
  webglUnavailableTitle: string;
  webglUnavailableBody: string;
  simplifiedModeLabel: string;
  skipIntroLabel: string;
}

const EN_DICTIONARY: Dictionary = {
  platformWordmark: "KARHABTI · TN",
  pageTitle: "Vehicle valuation",
  pageSubtitle: "Configuration",
  estimatedValueLabel: "Estimated market value",
  valuationPendingNote: "Valuation available once vehicle details and ML model are connected.",
  showcaseDisclaimer:
    "Reference 3D vehicle shown for interactive studio inspection; not a visual replica of every selected model.",
  leftPanelTitle: "Identity & usage",
  rightPanelTitle: "Technical specifications",
  resetLabel: "Reset",
  rotate360Label: "360°",
  resetCameraLabel: "Reset view",
  estimateCtaLabel: "Estimate price",
  estimatePendingHint: "Model pending",
  noVehicleSelected: "Configure vehicle",
  webglUnavailableTitle: "3D Viewport Unavailable",
  webglUnavailableBody:
    "WebGL is disabled or unsupported on this device. The accessible configuration interface remains available without 3D rendering.",
  simplifiedModeLabel: "2D view",
  skipIntroLabel: "Skip intro",
};

export function getDictionary(locale: Locale = "en"): Dictionary {
  void locale;
  return EN_DICTIONARY;
}

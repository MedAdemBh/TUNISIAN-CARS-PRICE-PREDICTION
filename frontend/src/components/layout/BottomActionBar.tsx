"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { FIELD_DEFINITIONS } from "@/config/fields";
import { getDictionary } from "@/config/i18n";
import { useExperienceStore } from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";

export function BottomActionBar() {
  const [submitting, setSubmitting] = useState(false);

  const configuration = useVehicleStore((s) => s.configuration);
  const validation = useVehicleStore((s) => s.validation);
  const setLastPredictionMessage = useVehicleStore((s) => s.setLastPredictionMessage);
  const locale = useExperienceStore((s) => s.locale);
  const dict = getDictionary(locale);

  const configuredCount = FIELD_DEFINITIONS.reduce((acc, field) => {
    const val = configuration[field.key];
    return val !== null && val !== undefined && val !== "" ? acc + 1 : acc;
  }, 0);

  const totalCount = FIELD_DEFINITIONS.length;
  const canSubmit = validation.complete && !submitting;

  const identityTitle =
    configuration.brand && configuration.model
      ? `${configuration.brand} ${configuration.model}`
      : configuration.brand || dict.noVehicleSelected;

  const secondarySpecs = [
    configuration.year ? String(configuration.year) : null,
    configuration.mileage_km !== null
      ? `${configuration.mileage_km.toLocaleString("en-US")} km`
      : null,
    configuration.fuel,
  ]
    .filter(Boolean)
    .join(" · ");

  const handleEstimate = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setLastPredictionMessage(null);
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicle: configuration, locale }),
      });
      const data = (await res.json()) as { message?: string };
      setLastPredictionMessage(
        data.message ?? "Configuration validated and ready for ML valuation."
      );
    } catch {
      setLastPredictionMessage("Unable to reach valuation endpoint.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="sticky bottom-0 z-30 flex flex-col gap-3 border-t border-[#EAEAEA] bg-[#FFFFFF]/95 px-5 py-3 text-[#111111] backdrop-blur-xs sm:px-8 lg:h-16 lg:flex-row lg:items-center lg:justify-between lg:py-0">
      {/* Left: Active vehicle spec summary */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="text-sm font-semibold tracking-tight text-[#111111]">
          {identityTitle}
        </span>
        <span className="text-xs text-[#777777]">
          {secondarySpecs || "Tunisian market · 8 specifications"}
        </span>
      </div>

      {/* Center: 8-segment step indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1" aria-hidden="true">
          {FIELD_DEFINITIONS.map((field) => {
            const val = configuration[field.key];
            const filled = val !== null && val !== undefined && val !== "";
            return (
              <span
                key={field.key}
                className={`h-1.5 w-3.5 transition-colors ${
                  filled ? "bg-[#111111]" : "bg-[#E5E5E5]"
                }`}
              />
            );
          })}
        </div>
        <span className="tabular-nums text-xs font-medium text-[#555555]">
          {configuredCount} / {totalCount} configured
        </span>
      </div>

      {/* Right: High-contrast primary action */}
      <div className="flex items-center justify-between gap-3 lg:justify-end">
        <button
          type="button"
          disabled={!canSubmit}
          aria-disabled={!canSubmit}
          onClick={handleEstimate}
          className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors ${
            canSubmit
              ? "cursor-pointer bg-[#111111] text-[#FFFFFF] hover:bg-[#333333]"
              : "cursor-not-allowed bg-[#F2F2F2] text-[#999999]"
          }`}
        >
          <span>{submitting ? "Validating…" : dict.estimateCtaLabel}</span>
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </footer>
  );
}

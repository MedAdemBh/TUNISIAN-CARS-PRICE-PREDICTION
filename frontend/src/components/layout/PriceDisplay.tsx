"use client";

import { getDictionary } from "@/config/i18n";
import { useExperienceStore } from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";

export function PriceDisplay() {
  const locale = useExperienceStore((s) => s.locale);
  const configuration = useVehicleStore((s) => s.configuration);
  const validation = useVehicleStore((s) => s.validation);
  const dict = getDictionary(locale);

  const selectedSummary = [
    configuration.brand,
    configuration.model,
    configuration.year ? String(configuration.year) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="pointer-events-none flex flex-col items-start text-left">
      <div className="flex items-center gap-2.5">
        <span className="h-[2px] w-5 bg-[#111111]" aria-hidden="true" />
        <span className="text-[11px] font-bold tracking-[0.16em] text-[#111111] uppercase">
          {dict.estimatedValueLabel}
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-2.5">
        <span className="tabular-nums text-5xl font-bold tracking-[0.02em] text-[#111111] sm:text-6xl">
          --,---
        </span>
        <span className="border-b-2 border-[#111111] pb-0.5 text-sm font-bold tracking-[0.12em] text-[#111111] uppercase">
          TND
        </span>
      </div>

      <p className="mt-2 text-xs font-medium text-[#666666]">
        {selectedSummary
          ? `${selectedSummary}${validation.complete ? " · Ready for valuation" : " · Complete specs to estimate"}`
          : dict.valuationPendingNote}
      </p>
    </div>
  );
}

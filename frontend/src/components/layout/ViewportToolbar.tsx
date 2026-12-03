"use client";

import { RotateCw, RotateCcw } from "lucide-react";
import { getDictionary } from "@/config/i18n";
import { useExperienceStore } from "@/stores/useExperienceStore";

export function ViewportToolbar() {
  const autoRotate = useExperienceStore((s) => s.autoRotate);
  const toggleAutoRotate = useExperienceStore((s) => s.toggleAutoRotate);
  const resetCamera = useExperienceStore((s) => s.resetCamera);
  const locale = useExperienceStore((s) => s.locale);
  const dict = getDictionary(locale);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleAutoRotate}
          aria-pressed={autoRotate}
          className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
            autoRotate
              ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
              : "border-[#D1D1D1] bg-[#FFFFFF]/95 text-[#111111] hover:bg-[#F7F7F7]"
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{dict.rotate360Label}</span>
        </button>

        <button
          type="button"
          onClick={resetCamera}
          className="flex items-center gap-1.5 border border-[#D1D1D1] bg-[#FFFFFF]/95 px-3 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F7F7F7]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{dict.resetCameraLabel}</span>
        </button>
      </div>

      <p className="max-w-md text-center text-[11px] text-[#777777]">{dict.showcaseDisclaimer}</p>
    </div>
  );
}

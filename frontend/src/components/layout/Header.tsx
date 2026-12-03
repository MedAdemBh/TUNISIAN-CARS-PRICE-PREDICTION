"use client";

import { HelpCircle, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { getDictionary } from "@/config/i18n";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useExperienceStore } from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";
import type { GraphicsQuality } from "@/types/vehicle";

const GRAPHICS_TIERS: GraphicsQuality[] = ["low", "medium", "high"];

export function Header() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const locale = useExperienceStore((s) => s.locale);
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const simplified2DMode = useExperienceStore((s) => s.simplified2DMode);
  const setGraphicsQuality = useExperienceStore((s) => s.setGraphicsQuality);
  const setReducedMotionOverride = useExperienceStore((s) => s.setReducedMotionOverride);
  const setSimplified2DMode = useExperienceStore((s) => s.setSimplified2DMode);
  const resetCamera = useExperienceStore((s) => s.resetCamera);
  const resetConfiguration = useVehicleStore((s) => s.resetConfiguration);

  const reducedMotion = usePrefersReducedMotion();
  const dict = getDictionary(locale);

  const handleResetAll = () => {
    resetConfiguration();
    resetCamera();
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#EFEFEF] bg-[#FFFFFF] px-5 sm:px-8">
      {/* Left: Editorial automotive wordmark + studio subtitle */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={resetCamera}
          aria-label="Return to exterior overview"
          className="group flex items-baseline gap-1.5 text-left focus:outline-none"
        >
          <span className="text-base font-bold tracking-[-0.03em] text-[#111111] sm:text-lg">
            KARHABTI
          </span>
          <span className="text-[10px] font-semibold tracking-[0.18em] text-[#888888] uppercase">
            TN
          </span>
        </button>

        <span className="hidden h-3.5 w-px bg-[#E5E5E5] sm:inline-block" aria-hidden="true" />

        <div className="hidden items-baseline gap-2 sm:flex">
          <h1 className="text-xs font-medium tracking-wide text-[#555555]">{dict.pageTitle}</h1>
        </div>
      </div>

      {/* Right: Borderless editorial utility links */}
      <nav aria-label="Studio controls" className="relative flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={handleResetAll}
          aria-label="Reset vehicle configuration"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#555555] transition-colors hover:bg-[#F5F5F5] hover:text-[#111111]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{dict.resetLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSettingsOpen((v) => !v);
            setHelpOpen(false);
          }}
          aria-expanded={settingsOpen}
          aria-label="Display settings"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors ${
            settingsOpen
              ? "bg-[#111111] text-[#FFFFFF]"
              : "text-[#555555] hover:bg-[#F5F5F5] hover:text-[#111111]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Display</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setHelpOpen((v) => !v);
            setSettingsOpen(false);
          }}
          aria-expanded={helpOpen}
          aria-label="Valuation help"
          className={`flex h-7 w-7 items-center justify-center transition-colors ${
            helpOpen
              ? "bg-[#111111] text-[#FFFFFF]"
              : "text-[#555555] hover:bg-[#F5F5F5] hover:text-[#111111]"
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {/* Minimal Display Settings Popover */}
        {settingsOpen && (
          <div
            role="dialog"
            aria-label="Display settings"
            className="absolute top-10 right-0 z-50 w-64 border border-[#111111] bg-[#FFFFFF] p-4 shadow-sm"
          >
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#777777] uppercase">
              Rendering quality
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1">
              {GRAPHICS_TIERS.map((tier) => {
                const active = graphicsQuality === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setGraphicsQuality(tier)}
                    aria-pressed={active}
                    className={`py-1.5 text-xs font-medium capitalize transition-colors ${
                      active
                        ? "bg-[#111111] text-[#FFFFFF]"
                        : "bg-[#F5F5F5] text-[#444444] hover:bg-[#EAEAEA]"
                    }`}
                  >
                    {tier}
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5 space-y-2.5 border-t border-[#EFEFEF] pt-3">
              <button
                type="button"
                onClick={() => setReducedMotionOverride(!reducedMotion)}
                aria-pressed={reducedMotion}
                className="flex w-full items-center justify-between text-xs text-[#111111]"
              >
                <span>Reduced motion</span>
                <span className={reducedMotion ? "font-semibold text-[#38852D]" : "text-[#888888]"}>
                  {reducedMotion ? "On" : "Off"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSimplified2DMode(!simplified2DMode)}
                aria-pressed={simplified2DMode}
                className="flex w-full items-center justify-between text-xs text-[#111111]"
              >
                <span>{dict.simplifiedModeLabel}</span>
                <span
                  className={simplified2DMode ? "font-semibold text-[#38852D]" : "text-[#888888]"}
                >
                  {simplified2DMode ? "On" : "Off"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Minimal Help Popover */}
        {helpOpen && (
          <div
            role="dialog"
            aria-label="Valuation help"
            className="absolute top-10 right-0 z-50 w-72 border border-[#111111] bg-[#FFFFFF] p-4 shadow-sm"
          >
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#777777] uppercase">
              Studio guide
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#555555]">
              Select any specification on the right form to inspect the relevant vehicle area.{" "}
              {dict.showcaseDisclaimer}
            </p>
          </div>
        )}
      </nav>
    </header>
  );
}

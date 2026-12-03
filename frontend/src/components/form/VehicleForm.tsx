"use client";

import { AlertCircle, ArrowRight, CheckCircle2, Info, Loader2 } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { SearchableSelect, type SelectOption } from "@/components/form/SearchableSelect";
import { FIELD_DEFINITIONS } from "@/config/fields";
import { getDictionary } from "@/config/i18n";
import type { MetadataQueryResult } from "@/lib/vehicleMetadata";
import { useExperienceStore } from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";

export function VehicleForm() {
  const [submitting, setSubmitting] = useState(false);

  const configuration = useVehicleStore((s) => s.configuration);
  const options = useVehicleStore((s) => s.options);
  const matchingConfigurations = useVehicleStore((s) => s.matchingConfigurations);
  const totalListingsAnalyzed = useVehicleStore((s) => s.totalListingsAnalyzed);
  const autoSelectedFields = useVehicleStore((s) => s.autoSelectedFields);
  const validation = useVehicleStore((s) => s.validation);
  const metadataLoading = useVehicleStore((s) => s.metadataLoading);
  const metadataError = useVehicleStore((s) => s.metadataError);
  const lastPredictionMessage = useVehicleStore((s) => s.lastPredictionMessage);

  const setField = useVehicleStore((s) => s.setField);
  const setMetadataFromApi = useVehicleStore((s) => s.setMetadataFromApi);
  const setMetadataLoading = useVehicleStore((s) => s.setMetadataLoading);
  const setMetadataError = useVehicleStore((s) => s.setMetadataError);
  const setLastPredictionMessage = useVehicleStore((s) => s.setLastPredictionMessage);
  const setActiveField = useExperienceStore((s) => s.setActiveField);
  const locale = useExperienceStore((s) => s.locale);
  const dict = getDictionary(locale);

  const mileageId = useId();

  // Sync dependent metadata options with backend single-source-of-truth endpoint
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (configuration.brand) params.set("brand", configuration.brand);
    if (configuration.model) params.set("model", configuration.model);
    if (configuration.year !== null) params.set("year", String(configuration.year));
    if (configuration.fuel) params.set("fuel", configuration.fuel);
    if (configuration.transmission) params.set("transmission", configuration.transmission);
    if (configuration.horsepower_cv !== null) {
      params.set("horsepower_cv", String(configuration.horsepower_cv));
    }

    setMetadataLoading(true);
    fetch(`/api/vehicle-metadata?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Metadata request failed (${res.status})`);
        }
        return (await res.json()) as MetadataQueryResult;
      })
      .then((data) => {
        setMetadataFromApi(data);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setMetadataError("Unable to refresh vehicle options; using cached catalog.");
      });

    return () => controller.abort();
  }, [
    configuration.brand,
    configuration.model,
    configuration.year,
    configuration.fuel,
    configuration.transmission,
    configuration.horsepower_cv,
    setMetadataError,
    setMetadataFromApi,
    setMetadataLoading,
  ]);

  const brandOptions = useMemo<SelectOption<string>[]>(
    () => options.brands.map((b) => ({ value: b, label: b })),
    [options.brands]
  );

  const modelOptions = useMemo<SelectOption<string>[]>(
    () => options.models.map((m) => ({ value: m, label: m })),
    [options.models]
  );

  const yearOptions = useMemo<SelectOption<number>[]>(
    () => options.years.map((y) => ({ value: y, label: String(y) })),
    [options.years]
  );

  const fuelOptions = useMemo<SelectOption<string>[]>(
    () => options.fuels.map((f) => ({ value: f, label: f })),
    [options.fuels]
  );

  const transmissionOptions = useMemo<SelectOption<string>[]>(
    () => options.transmissions.map((t) => ({ value: t, label: t })),
    [options.transmissions]
  );

  const hpOptions = useMemo<SelectOption<number>[]>(
    () => options.horsepowers.map((cv) => ({ value: cv, label: `${cv} CV` })),
    [options.horsepowers]
  );

  const capacityOptions = useMemo<SelectOption<string>[]>(
    () => options.engineCapacities.map((c) => ({ value: c.raw, label: c.label })),
    [options.engineCapacities]
  );

  const isAutoSelected = (key: (typeof autoSelectedFields)[number]) =>
    autoSelectedFields.includes(key);

  const configuredCount = FIELD_DEFINITIONS.reduce((acc, field) => {
    const val = configuration[field.key];
    return val !== null && val !== undefined && val !== "" ? acc + 1 : acc;
  }, 0);
  const canSubmit = validation.complete && !submitting;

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
    <form
      onSubmit={(e) => e.preventDefault()}
      aria-label="Vehicle configuration form"
      className="flex flex-col gap-7"
    >
      {/* Form header */}
      <div className="flex items-baseline justify-between border-b border-[#EBEBEB] pb-3.5">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[#111111]">
            Vehicle specifications
          </h2>
          <p className="mt-0.5 text-xs text-[#777777]">
            Options filtered from {totalListingsAnalyzed.toLocaleString("en-US")} Tunisian market
            listings
          </p>
        </div>
        <span className="tabular-nums text-[11px] font-medium text-[#777777]">
          {configuration.brand ? `${matchingConfigurations} matches` : `${options.brands.length} brands`}
        </span>
      </div>

      {/* Group 1: Vehicle Identity & Usage */}
      <section aria-label="Identity and usage" className="flex flex-col gap-3.5">
        <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[#777777] uppercase">
          01 · Identity &amp; usage
        </h3>

        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
          <SearchableSelect
            label="Brand"
            placeholder="Select brand"
            options={brandOptions}
            value={configuration.brand}
            onChange={(val) => setField("brand", val)}
            onFocusField={() => setActiveField("brand")}
            error={validation.errors.brand}
          />

          <SearchableSelect
            label="Model"
            placeholder="Select model"
            options={modelOptions}
            value={configuration.model}
            onChange={(val) => setField("model", val)}
            onFocusField={() => setActiveField("model")}
            disabled={!configuration.brand}
            disabledHint={!configuration.brand ? "Select a brand first" : undefined}
            loading={metadataLoading}
            autoSelected={isAutoSelected("model")}
            error={validation.errors.model}
          />

          <SearchableSelect
            label="Year"
            placeholder="Select year"
            options={yearOptions}
            value={configuration.year}
            onChange={(val) => setField("year", val)}
            onFocusField={() => setActiveField("year")}
            disabled={!configuration.model}
            disabledHint={!configuration.model ? "Select a model first" : undefined}
            loading={metadataLoading}
            autoSelected={isAutoSelected("year")}
            error={validation.errors.year}
          />

          {/* Numeric Mileage (km) */}
          <div className="flex flex-col">
            <label
              htmlFor={mileageId}
              className="mb-1.5 text-xs font-medium tracking-wide text-[#111111]"
            >
              Mileage (km)
            </label>
            <div
              className={`flex h-10 items-center border px-3 transition-colors ${
                validation.errors.mileage_km
                  ? "border-[#B91C1C]"
                  : "border-[#D9D9D9] focus-within:border-[#111111]"
              }`}
            >
              <input
                id={mileageId}
                type="number"
                inputMode="numeric"
                min={0}
                max={600000}
                step={1000}
                placeholder="e.g. 120000"
                value={configuration.mileage_km ?? ""}
                onFocus={() => setActiveField("mileage_km")}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  if (raw === "") {
                    setField("mileage_km", null);
                    return;
                  }
                  const num = Number(raw);
                  setField("mileage_km", Number.isFinite(num) ? num : null);
                }}
                className="tabular-nums w-full bg-transparent text-sm text-[#111111] placeholder:text-[#888888] focus:outline-none"
              />
              <span className="ml-2 shrink-0 text-xs font-medium text-[#888888]">km</span>
            </div>
            {validation.errors.mileage_km && (
              <p className="mt-1 text-[11px] text-[#B91C1C]">{validation.errors.mileage_km}</p>
            )}
            {!validation.errors.mileage_km && validation.warnings.mileage_km && (
              <p className="mt-1 text-[11px] text-[#854D0E]">{validation.warnings.mileage_km}</p>
            )}
          </div>
        </div>
      </section>

      {/* Group 2: Powertrain & Specifications */}
      <section aria-label="Powertrain and specifications" className="flex flex-col gap-3.5">
        <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[#777777] uppercase">
          02 · Powertrain &amp; specifications
        </h3>

        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
          <SearchableSelect
            label="Fuel type"
            placeholder="Select fuel type"
            options={fuelOptions}
            value={configuration.fuel}
            onChange={(val) => setField("fuel", val)}
            onFocusField={() => setActiveField("fuel")}
            disabled={!configuration.model}
            disabledHint={!configuration.model ? "Select a model first" : undefined}
            loading={metadataLoading}
            autoSelected={isAutoSelected("fuel")}
            searchable={fuelOptions.length > 5}
            error={validation.errors.fuel}
          />

          <SearchableSelect
            label="Transmission"
            placeholder="Select transmission"
            options={transmissionOptions}
            value={configuration.transmission}
            onChange={(val) => setField("transmission", val)}
            onFocusField={() => setActiveField("transmission")}
            disabled={!configuration.model}
            disabledHint={!configuration.model ? "Select a model first" : undefined}
            loading={metadataLoading}
            autoSelected={isAutoSelected("transmission")}
            searchable={false}
            error={validation.errors.transmission}
          />

          <SearchableSelect
            label="Fiscal Horsepower (CV)"
            placeholder="Select CV"
            options={hpOptions}
            value={configuration.horsepower_cv}
            onChange={(val) => setField("horsepower_cv", val)}
            onFocusField={() => setActiveField("horsepower_cv")}
            disabled={!configuration.model}
            disabledHint={!configuration.model ? "Select a model first" : undefined}
            loading={metadataLoading}
            autoSelected={isAutoSelected("horsepower_cv")}
            error={validation.errors.horsepower_cv}
          />

          <SearchableSelect
            label="Engine Capacity (cc)"
            placeholder="Select capacity"
            options={capacityOptions}
            value={configuration.engine_capacity}
            onChange={(val) => setField("engine_capacity", val)}
            onFocusField={() => setActiveField("engine_capacity")}
            disabled={!configuration.model}
            disabledHint={!configuration.model ? "Select a model first" : undefined}
            loading={metadataLoading}
            autoSelected={isAutoSelected("engine_capacity")}
            error={validation.errors.engine_capacity}
          />
        </div>
      </section>

      {/* Inline status & dataset notices */}
      {metadataError && (
        <div
          role="status"
          className="flex items-start gap-2 border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#777777]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
          <span>{metadataError}</span>
        </div>
      )}

      {validation.datasetNotice && (
        <div
          role="status"
          className="flex items-start gap-2 border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#555555]"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#111111]" aria-hidden="true" />
          <span>{validation.datasetNotice}</span>
        </div>
      )}

      {lastPredictionMessage && (
        <div
          role="status"
          className="flex items-start gap-2 border border-[#111111] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#111111]"
        >
          <CheckCircle2
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38852D]"
            aria-hidden="true"
          />
          <span>{lastPredictionMessage}</span>
        </div>
      )}

      {/* Primary Valuation Action Block (integrated into form, zero footer bar) */}
      <div className="mt-1 border-t border-[#EFEFEF] pt-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1" aria-hidden="true">
            {FIELD_DEFINITIONS.map((field) => {
              const val = configuration[field.key];
              const filled = val !== null && val !== undefined && val !== "";
              return (
                <span
                  key={field.key}
                  className={`h-1.5 w-4 transition-colors ${
                    filled ? "bg-[#111111]" : "bg-[#E5E5E5]"
                  }`}
                />
              );
            })}
          </div>
          <span className="tabular-nums text-xs font-medium text-[#555555]">
            {configuredCount} / {FIELD_DEFINITIONS.length} configured
          </span>
        </div>

        <button
          type="button"
          disabled={!canSubmit}
          aria-disabled={!canSubmit}
          onClick={handleEstimate}
          className={`flex h-12 w-full items-center justify-between px-5 text-sm font-semibold tracking-wide transition-all ${
            canSubmit
              ? "cursor-pointer bg-[#111111] text-[#FFFFFF] hover:bg-[#2A2A2A]"
              : "cursor-not-allowed border border-[#E5E5E5] bg-[#F7F7F7] text-[#888888]"
          }`}
        >
          <span>{submitting ? "Validating configuration…" : dict.estimateCtaLabel}</span>
          <span className="flex items-center gap-2 text-xs font-medium opacity-85">
            <span>{canSubmit ? "Run valuation" : "Complete 8 specs"}</span>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>
      </div>
    </form>
  );
}

"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import type { FieldDefinition } from "@/config/fields";
import { useExperienceStore } from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";

interface ConfigPanelProps {
  title: string;
  fields: readonly FieldDefinition[];
}

export function ConfigPanel({ title, fields }: ConfigPanelProps) {
  const activeField = useExperienceStore((s) => s.activeField);
  const setActiveField = useExperienceStore((s) => s.setActiveField);
  const configuration = useVehicleStore((s) => s.configuration);

  return (
    <section aria-label={title} className="flex flex-col bg-[#FFFFFF]">
      <h2 className="border-b border-[#E5E5E5] pb-2.5 text-xs font-medium text-[#777777]">
        {title}
      </h2>

      <div className="divide-y divide-[#E5E5E5] border-b border-[#E5E5E5]">
        {fields.map((field) => {
          const isExpanded = activeField === field.key;
          const rawValue = configuration[field.key];
          const hasValue = rawValue !== null && rawValue !== undefined && rawValue !== "";
          const displayValue = hasValue ? String(rawValue) : field.placeholder;

          return (
            <div key={field.key}>
              <button
                type="button"
                onClick={() => setActiveField(isExpanded ? null : field.key)}
                aria-expanded={isExpanded}
                className="flex w-full items-center justify-between py-3.5 text-left transition-colors hover:bg-[#F7F7F7]/70"
              >
                <div className="min-w-0 pr-3">
                  <div className="text-sm font-medium text-[#111111]">{field.label}</div>
                  <div
                    className={`mt-0.5 truncate text-xs ${
                      hasValue ? "font-medium text-[#38852D]" : "text-[#777777]"
                    }`}
                  >
                    {displayValue}
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#111111]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#777777]" aria-hidden="true" />
                )}
              </button>

              {isExpanded && (
                <div className="bg-[#F7F7F7] px-3 py-3 text-xs leading-relaxed text-[#777777]">
                  {field.placeholder}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

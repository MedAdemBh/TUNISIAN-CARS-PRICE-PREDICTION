"use client";

import type {
  SignatureVehicleId,
  VehiclePaintVariant,
} from "@/components/three/vehicle/vehicleAsset.types";
import { CAMERA_PRESETS } from "@/config/stages";
import { useExperienceStore } from "@/stores/useExperienceStore";
import type { CameraPresetId } from "@/types/vehicle";

const PAINT_VARIANTS: Array<{ id: VehiclePaintVariant; label: string }> = [
  { id: "Silver Metallic", label: "Silver" },
  { id: "Torched Graphite", label: "Graphite" },
  { id: "Carmine Candy", label: "Carmine" },
  { id: "Pearly Swirly", label: "Pearl" },
];

const VEHICLE_OPTIONS: Array<{ id: SignatureVehicleId; label: string }> = [
  { id: "used-car", label: "Used Hatchback (Red)" },
  { id: "carconcept", label: "CarConcept (Silver)" },
];

const CAMERA_PRESET_LIST = Object.values(CAMERA_PRESETS);

/**
 * Isolated developer-only diagnostic overlay.
 * Rendered ONLY when `?debug=1` is present in the URL.
 */
export function DevDiagnosticsPanel() {
  const activeVehicle = useExperienceStore((s) => s.activeVehicle);
  const cameraPreset = useExperienceStore((s) => s.cameraPreset);
  const webglStatus = useExperienceStore((s) => s.webglStatus);
  const assetStatus = useExperienceStore((s) => s.assetStatus);
  const vehicleDiagnostics = useExperienceStore((s) => s.vehicleDiagnostics);
  const setActiveVehicle = useExperienceStore((s) => s.setActiveVehicle);
  const setCameraPreset = useExperienceStore((s) => s.setCameraPreset);
  const patchVehicleDiagnostics = useExperienceStore((s) => s.patchVehicleDiagnostics);

  return (
    <aside
      aria-label="Developer Diagnostics"
      className="fixed right-4 top-20 z-50 w-72 border border-[#111111] bg-[#FFFFFF]/95 p-3 text-xs text-[#111111] shadow-sm"
    >
      <div className="mb-2 flex items-center justify-between border-b border-[#E5E5E5] pb-1.5">
        <span className="font-medium">Dev Rig Diagnostics</span>
        <span className="tabular-nums text-[10px] text-[#777777]">
          WebGL:{webglStatus} · Asset:{assetStatus}
        </span>
      </div>

      {/* Vehicle model switcher */}
      <div className="mb-2 grid grid-cols-2 gap-1">
        {VEHICLE_OPTIONS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setActiveVehicle(v.id)}
            className={`border px-1.5 py-1 text-[10px] ${
              activeVehicle === v.id
                ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                : "border-[#D1D1D1] bg-[#FFFFFF] text-[#111111]"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="mb-2 grid grid-cols-2 gap-1">
        {CAMERA_PRESET_LIST.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setCameraPreset(preset.id as CameraPresetId)}
            className={`border px-1.5 py-1 text-left text-[10px] ${
              preset.id === cameraPreset
                ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                : "border-[#D1D1D1] bg-[#FFFFFF] text-[#111111]"
            }`}
          >
            {preset.id}
          </button>
        ))}
      </div>

      <div className="mb-2 grid grid-cols-5 gap-1">
        <button
          type="button"
          onClick={() => patchVehicleDiagnostics({ hoodOpen: !vehicleDiagnostics.hoodOpen })}
          disabled={activeVehicle === "used-car"}
          className={`border py-1 text-[10px] disabled:opacity-40 ${
            vehicleDiagnostics.hoodOpen ? "bg-[#000000] text-[#FFFFFF]" : "border-[#D1D1D1]"
          }`}
        >
          Hood
        </button>
        <button
          type="button"
          onClick={() => patchVehicleDiagnostics({ doorsOpen: !vehicleDiagnostics.doorsOpen })}
          disabled={activeVehicle === "used-car"}
          className={`border py-1 text-[10px] disabled:opacity-40 ${
            vehicleDiagnostics.doorsOpen ? "bg-[#000000] text-[#FFFFFF]" : "border-[#D1D1D1]"
          }`}
        >
          Doors
        </button>
        <button
          type="button"
          onClick={() =>
            patchVehicleDiagnostics({ wheelsSpinning: !vehicleDiagnostics.wheelsSpinning })
          }
          className={`border py-1 text-[10px] ${
            vehicleDiagnostics.wheelsSpinning ? "bg-[#000000] text-[#FFFFFF]" : "border-[#D1D1D1]"
          }`}
        >
          Spin
        </button>
        <button
          type="button"
          onClick={() =>
            patchVehicleDiagnostics({
              steerAngleDeg: vehicleDiagnostics.steerAngleDeg === 0 ? 22 : 0,
            })
          }
          className={`border py-1 text-[10px] ${
            vehicleDiagnostics.steerAngleDeg !== 0
              ? "bg-[#000000] text-[#FFFFFF]"
              : "border-[#D1D1D1]"
          }`}
        >
          Steer
        </button>
        <button
          type="button"
          onClick={() =>
            patchVehicleDiagnostics({ headlightsOn: !vehicleDiagnostics.headlightsOn })
          }
          className={`border py-1 text-[10px] ${
            vehicleDiagnostics.headlightsOn ? "bg-[#000000] text-[#FFFFFF]" : "border-[#D1D1D1]"
          }`}
        >
          Lights
        </button>
      </div>

      {activeVehicle === "carconcept" && (
        <div className="grid grid-cols-4 gap-1">
          {PAINT_VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => patchVehicleDiagnostics({ paintVariant: v.id })}
              className={`border py-1 text-[10px] ${
                vehicleDiagnostics.paintVariant === v.id
                  ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                  : "border-[#D1D1D1]"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}

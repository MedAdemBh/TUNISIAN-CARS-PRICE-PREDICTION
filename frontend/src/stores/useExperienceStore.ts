import { create } from "zustand";
import type {
  SignatureVehicleId,
  VehicleDiagnosticState,
} from "@/components/three/vehicle/vehicleAsset.types";
import { FIELD_BY_KEY } from "@/config/fields";
import type { Locale } from "@/config/i18n";
import { EXPERIENCE_STAGES } from "@/config/stages";
import type {
  AssetLoadStatus,
  CameraPresetId,
  ExperienceStage,
  GraphicsQuality,
  ValuationStatus,
  VehicleFieldKey,
  WebGLStatus,
} from "@/types/vehicle";

/**
 * Global application & experience state.
 * Transient per-frame 3D values (positions, rotations, opacity ticks) are NEVER stored here.
 */
interface ExperienceStoreState {
  stage: ExperienceStage;
  activeVehicle: SignatureVehicleId;
  cameraPreset: CameraPresetId;
  activeField: VehicleFieldKey | null;
  autoRotate: boolean;
  cameraResetNonce: number;
  isTransitioning: boolean;
  introPlaying: boolean;
  introCompleted: boolean;
  introSkipped: boolean;
  graphicsQuality: GraphicsQuality;
  soundMuted: boolean;
  reducedMotionOverride: boolean | null;
  simplified2DMode: boolean;
  locale: Locale;
  webglStatus: WebGLStatus;
  assetStatus: AssetLoadStatus;
  assetError: string | null;
  valuationStatus: ValuationStatus;
  vehicleDiagnostics: VehicleDiagnosticState;

  setStage: (nextStage: ExperienceStage) => void;
  setActiveVehicle: (vehicle: SignatureVehicleId) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setActiveField: (field: VehicleFieldKey | null) => void;
  toggleAutoRotate: () => void;
  resetCamera: () => void;
  setTransitioning: (active: boolean) => void;
  completeIntro: () => void;
  skipIntro: () => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  toggleSoundMuted: () => void;
  setReducedMotionOverride: (value: boolean | null) => void;
  setSimplified2DMode: (enabled: boolean) => void;
  setLocale: (locale: Locale) => void;
  setWebGLStatus: (status: WebGLStatus) => void;
  setAssetStatus: (status: AssetLoadStatus, error?: string | null) => void;
  setValuationStatus: (status: ValuationStatus) => void;
  patchVehicleDiagnostics: (partial: Partial<VehicleDiagnosticState>) => void;
}

const stageToDefaultCamera = new Map<ExperienceStage, CameraPresetId>(
  EXPERIENCE_STAGES.map((s) => [s.id, s.defaultCamera])
);

export const DEFAULT_VEHICLE_DIAGNOSTICS: VehicleDiagnosticState = {
  hoodOpen: false,
  doorsOpen: false,
  headlightsOn: true,
  wheelsSpinning: false,
  steerAngleDeg: 0,
  paintVariant: "Aged Vintage Red",
};

export const useExperienceStore = create<ExperienceStoreState>((set, get) => ({
  stage: "identity",
  activeVehicle: "used-car",
  cameraPreset: "exterior",
  activeField: null,
  autoRotate: false,
  cameraResetNonce: 0,
  isTransitioning: false,
  introPlaying: false,
  introCompleted: true,
  introSkipped: true,
  graphicsQuality: "high",
  soundMuted: true,
  reducedMotionOverride: null,
  simplified2DMode: false,
  locale: "en",
  webglStatus: "checking",
  assetStatus: "loading",
  assetError: null,
  valuationStatus: "idle",
  vehicleDiagnostics: DEFAULT_VEHICLE_DIAGNOSTICS,

  setStage: (nextStage) => {
    const current = get();
    if (current.stage === nextStage && !current.introPlaying) {
      return;
    }
    const nextCamera = stageToDefaultCamera.get(nextStage) ?? "exterior";
    set({
      stage: nextStage,
      cameraPreset: nextCamera,
      ...(current.introPlaying
        ? { introPlaying: false, introCompleted: true, introSkipped: true }
        : {}),
    });
  },
  setActiveVehicle: (activeVehicle) =>
    set((s) => ({
      activeVehicle,
      vehicleDiagnostics: {
        ...s.vehicleDiagnostics,
        hoodOpen: false,
        doorsOpen: false,
        paintVariant: activeVehicle === "used-car" ? "Aged Vintage Red" : "Silver Metallic",
      },
    })),
  setCameraPreset: (preset) => {
    const current = get();
    if (current.cameraPreset === preset && !current.introPlaying) {
      return;
    }
    set({
      cameraPreset: preset,
      autoRotate: false,
      ...(current.introPlaying
        ? { introPlaying: false, introCompleted: true, introSkipped: true }
        : {}),
    });
  },
  setActiveField: (field) => {
    const current = get();
    if (current.activeField === field) {
      return;
    }

    if (field === null) {
      set({
        activeField: null,
        cameraPreset: "exterior",
        autoRotate: false,
        vehicleDiagnostics: {
          ...current.vehicleDiagnostics,
          hoodOpen: false,
          doorsOpen: false,
        },
      });
      return;
    }

    const def = FIELD_BY_KEY.get(field);
    if (!def) {
      return;
    }

    const supportsCompartments = current.activeVehicle === "carconcept";
    const isEngineGroup = supportsCompartments && def.interactionGroup === "engine";
    const isCockpitGroup = supportsCompartments && def.interactionGroup === "cockpit";

    set({
      activeField: field,
      cameraPreset: def.cameraPreset,
      autoRotate: false,
      ...(current.introPlaying
        ? { introPlaying: false, introCompleted: true, introSkipped: true }
        : {}),
      vehicleDiagnostics: {
        ...current.vehicleDiagnostics,
        hoodOpen: isEngineGroup,
        doorsOpen: isCockpitGroup,
      },
    });
  },
  toggleAutoRotate: () =>
    set((s) => ({
      autoRotate: !s.autoRotate,
      ...(s.introPlaying
        ? { introPlaying: false, introCompleted: true, introSkipped: true }
        : {}),
    })),
  resetCamera: () =>
    set((s) => ({
      activeField: null,
      cameraPreset: "exterior",
      autoRotate: false,
      cameraResetNonce: s.cameraResetNonce + 1,
      ...(s.introPlaying
        ? { introPlaying: false, introCompleted: true, introSkipped: true }
        : {}),
      vehicleDiagnostics: {
        ...s.vehicleDiagnostics,
        hoodOpen: false,
        doorsOpen: false,
      },
    })),
  setTransitioning: (active) => set({ isTransitioning: active }),
  completeIntro: () =>
    set({
      introPlaying: false,
      introCompleted: true,
    }),
  skipIntro: () =>
    set({
      introPlaying: false,
      introCompleted: true,
      introSkipped: true,
      stage: "identity",
      cameraPreset: "exterior",
    }),
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  toggleSoundMuted: () => set((s) => ({ soundMuted: !s.soundMuted })),
  setReducedMotionOverride: (reducedMotionOverride) => set({ reducedMotionOverride }),
  setSimplified2DMode: (simplified2DMode) => set({ simplified2DMode }),
  setLocale: (locale) => set({ locale }),
  setWebGLStatus: (webglStatus) => set({ webglStatus }),
  setAssetStatus: (assetStatus, assetError = null) => set({ assetStatus, assetError }),
  setValuationStatus: (valuationStatus) => set({ valuationStatus }),
  patchVehicleDiagnostics: (partial) =>
    set((s) => ({
      vehicleDiagnostics: {
        ...s.vehicleDiagnostics,
        ...partial,
      },
    })),
}));

import type { CameraPreset, CameraPresetId, ExperienceStage } from "@/types/vehicle";

export interface StageDefinition {
  id: ExperienceStage;
  stepNumber: string;
  label: string;
  defaultCamera: CameraPresetId;
}

export const EXPERIENCE_STAGES: readonly StageDefinition[] = [
  { id: "intro", stepNumber: "01", label: "Arrival", defaultCamera: "intro" },
  { id: "identity", stepNumber: "02", label: "Identity", defaultCamera: "exterior" },
  { id: "engine", stepNumber: "03", label: "Engine Bay", defaultCamera: "engineBay" },
  { id: "cockpit", stepNumber: "04", label: "Cockpit", defaultCamera: "cockpit" },
  { id: "inspection", stepNumber: "05", label: "Inspection", defaultCamera: "sideProfile" },
  { id: "valuation", stepNumber: "06", label: "Valuation", defaultCamera: "valuation" },
] as const;

/**
 * Studio camera presets calibrated for both the default 1990s hatchback (~4.28m L x 1.44m H)
 * and the alternative CarConcept rig, grounded at y = 0, facing +Z.
 */
export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  intro: {
    id: "intro",
    label: "Establishing",
    position: [4.35, 1.55, 4.65],
    target: [0, 0.56, 0.05],
    fov: 36,
  },
  exterior: {
    id: "exterior",
    label: "Exterior 3/4",
    position: [3.95, 1.44, 4.35],
    target: [0, 0.58, 0.05],
    fov: 36,
  },
  brandEmblem: {
    id: "brandEmblem",
    label: "Front Emblem",
    position: [0.28, 0.92, 3.25],
    target: [0, 0.58, 1.95],
    fov: 34,
  },
  sideProfile: {
    id: "sideProfile",
    label: "Side Profile",
    position: [6.6, 1.18, 0.0],
    target: [0, 0.62, 0.0],
    fov: 36,
  },
  engineBay: {
    id: "engineBay",
    label: "Front Hood / Engine",
    position: [1.75, 1.85, 2.25],
    target: [0, 0.68, 1.35],
    fov: 38,
  },
  engineDetail: {
    id: "engineDetail",
    label: "Engine / Grille Detail",
    position: [1.35, 1.65, 2.05],
    target: [0, 0.62, 1.45],
    fov: 36,
  },
  cockpit: {
    id: "cockpit",
    label: "Cabin / Odometer",
    position: [-1.65, 1.38, 0.45],
    target: [0.05, 0.88, 0.2],
    fov: 42,
  },
  transmission: {
    id: "transmission",
    label: "Center Console",
    position: [-1.55, 1.35, -0.25],
    target: [0.0, 0.78, 0.15],
    fov: 40,
  },
  rearPlate: {
    id: "rearPlate",
    label: "Rear Elevation",
    position: [0.45, 1.08, -3.75],
    target: [0, 0.58, -1.65],
    fov: 36,
  },
  valuation: {
    id: "valuation",
    label: "Valuation 3/4",
    position: [3.85, 1.55, -3.75],
    target: [0, 0.56, 0.0],
    fov: 36,
  },
};

import type * as THREE from "three";

export type SignatureVehicleId = "used-car" | "carconcept";

export type VehiclePaintVariant =
  | "Aged Vintage Red"
  | "Silver Metallic"
  | "Torched Graphite"
  | "Carmine Candy"
  | "Pearly Swirly";

export interface VehicleCapabilities {
  canRotateWheels: boolean;
  canSteerFrontWheels: boolean;
  canOpenHood: boolean;
  hasEngineBay: boolean;
  canOpenDoors: boolean;
  hasCockpit: boolean;
  canControlHeadlights: boolean;
}

export interface WheelPivotRig {
  /** Outer yaw group used only on front wheels for steering around vertical axis. */
  steerPivot: THREE.Group | null;
  /** Inner spin group oriented so local X rotation rolls the wheel forward cleanly. */
  rollPivot: THREE.Group;
  /** Original asset node inside the wheel assembly. */
  sourceNode: THREE.Object3D;
}

export interface VehicleRig {
  root: THREE.Group;
  body: THREE.Object3D | null;
  hood: THREE.Object3D | null;
  engine: THREE.Object3D | null;
  rearHatch: THREE.Object3D | null;
  interior: THREE.Object3D | null;
  steeringWheel: THREE.Object3D | null;
  wheels: {
    frontLeft: WheelPivotRig | null;
    frontRight: WheelPivotRig | null;
    rearLeft: WheelPivotRig | null;
    rearRight: WheelPivotRig | null;
  };
  doors: {
    left: THREE.Object3D | null;
    right: THREE.Object3D | null;
  };
  headlights: THREE.Object3D[];
  taillights: THREE.Object3D[];
  capabilities: VehicleCapabilities;
  missingExpectedNodes: string[];
  boundingBox: {
    size: [number, number, number];
    center: [number, number, number];
  };
}

export interface VehicleDiagnosticState {
  hoodOpen: boolean;
  doorsOpen: boolean;
  headlightsOn: boolean;
  wheelsSpinning: boolean;
  steerAngleDeg: number;
  paintVariant: VehiclePaintVariant;
}

export interface VehicleAssetManifest {
  id: string;
  name: string;
  source: string;
  creator: string;
  license: string;
  originalFormat: string;
  runtimeFormat: string;
  runtimeFileSizeBytes: number;
  geometryStats: {
    meshes: number;
    vertices: number;
    triangles: number;
  };
  materialStats: {
    materials: number;
    textures: number;
    variants: VehiclePaintVariant[];
  };
  coordinateSystem: string;
  supportedInteractions: string[];
  knownLimitations: string[];
  logicalMappings: Record<string, string | string[]>;
}

import * as THREE from "three";
import type {
  SignatureVehicleId,
  VehicleCapabilities,
  VehicleRig,
  WheelPivotRig,
} from "@/components/three/vehicle/vehicleAsset.types";

const EXPECTED_NODE_MAP = {
  body: "BodyUnderside",
  hood: "BodyHood",
  engine: "Engine",
  rearHatch: "BodyRearPanelsColor1",
  leftDoor: "BodyDoorLColor1",
  rightDoor: "BodyDoorRColor1",
  frontLeftWheel: "WheelFrontL",
  frontRightWheel: "WheelFrontR",
  rearLeftWheel: "WheelRearL",
  rearRightWheel: "WheelRearR",
  headlights: "BodyHeadlights",
  taillights: "BodyTaillights",
  interior: "InteriorDashMid",
  steeringWheel: "InteriorSteeringCylinder",
} as const;

const USED_CAR_WHEEL_PREFIXES = [
  "107 reused Alloy_five_spoke_rim",
  "107 reused Center_cap",
  "107 reused Lug_1",
  "107 reused Lug_2",
  "107 reused Lug_3",
  "107 reused Lug_4",
  "107 reused Lug_5",
  "107 reused Sculpted_tyre",
  "107 reused Valve_stem",
  "Siped tread blocks",
  "Brake rotor hat",
  "Ventilated brake rotor",
] as const;

function createWheelPivot(
  sourceNode: THREE.Object3D | null,
  parent: THREE.Object3D | null,
  allowSteering: boolean
): WheelPivotRig | null {
  if (!sourceNode || !parent) {
    return null;
  }

  const hubPosition = sourceNode.position.clone();
  const rollPivot = new THREE.Group();
  rollPivot.name = `${sourceNode.name}_RollPivot`;

  let steerPivot: THREE.Group | null = null;
  if (allowSteering) {
    steerPivot = new THREE.Group();
    steerPivot.name = `${sourceNode.name}_SteerPivot`;
    steerPivot.position.copy(hubPosition);
    steerPivot.add(rollPivot);
    parent.add(steerPivot);
  } else {
    rollPivot.position.copy(hubPosition);
    parent.add(rollPivot);
  }

  sourceNode.position.set(0, 0, 0);
  sourceNode.rotation.set(0, 0, 0);
  sourceNode.updateMatrix();
  rollPivot.add(sourceNode);

  return {
    steerPivot,
    rollPivot,
    sourceNode,
  };
}

function createUsedCarWheelGroup(
  sceneRoot: THREE.Group,
  suffix: "" | ".001" | ".002" | ".003",
  label: string,
  allowSteering: boolean
): WheelPivotRig | null {
  const parts: THREE.Object3D[] = [];
  for (const prefix of USED_CAR_WHEEL_PREFIXES) {
    const node = sceneRoot.getObjectByName(`${prefix}${suffix}`);
    if (node) {
      parts.push(node);
    }
  }
  if (parts.length === 0) {
    return null;
  }

  sceneRoot.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const part of parts) {
    box.expandByObject(part);
  }
  const worldCenter = box.getCenter(new THREE.Vector3());
  const localCenter = sceneRoot.worldToLocal(worldCenter.clone());

  const rollPivot = new THREE.Group();
  rollPivot.name = `${label}_RollPivot`;

  const wheelGroup = new THREE.Group();
  wheelGroup.name = label;

  let steerPivot: THREE.Group | null = null;
  if (allowSteering) {
    steerPivot = new THREE.Group();
    steerPivot.name = `${label}_SteerPivot`;
    steerPivot.position.copy(localCenter);
    steerPivot.add(rollPivot);
    sceneRoot.add(steerPivot);
  } else {
    rollPivot.position.copy(localCenter);
    sceneRoot.add(rollPivot);
  }

  rollPivot.add(wheelGroup);
  sceneRoot.updateMatrixWorld(true);

  for (const part of parts) {
    wheelGroup.attach(part);
  }

  return {
    steerPivot,
    rollPivot,
    sourceNode: wheelGroup,
  };
}

/**
 * Builds the VehicleRig for the CC0 5-door compact hatchback (rotated +90 deg Y so front = +Z).
 */
export function buildUsedCarRig(sceneRoot: THREE.Group): VehicleRig {
  sceneRoot.rotation.set(0, Math.PI / 2, 0);
  sceneRoot.position.set(0, 0, 0);
  sceneRoot.updateMatrixWorld(true);

  const frontLeft = createUsedCarWheelGroup(sceneRoot, "", "UsedWheelFL", true);
  const frontRight = createUsedCarWheelGroup(sceneRoot, ".001", "UsedWheelFR", true);
  const rearLeft = createUsedCarWheelGroup(sceneRoot, ".002", "UsedWheelRL", false);
  const rearRight = createUsedCarWheelGroup(sceneRoot, ".003", "UsedWheelRR", false);

  const body = sceneRoot.getObjectByName("Watertight 14-station body shell") ?? null;
  const interior = sceneRoot.getObjectByName("Center console") ?? null;
  const steeringWheel = sceneRoot.getObjectByName("Steering rim") ?? null;

  const headlights: THREE.Object3D[] = [];
  for (const name of [
    "Faceted headlamp reflector interior",
    "Faceted headlamp reflector interior.001",
  ]) {
    const n = sceneRoot.getObjectByName(name);
    if (n) headlights.push(n);
  }

  const taillights: THREE.Object3D[] = [];
  for (const name of [
    "Flush corner wrapping ruby lamp lens",
    "Flush corner wrapping ruby lamp lens.001",
  ]) {
    const n = sceneRoot.getObjectByName(name);
    if (n) taillights.push(n);
  }

  // Align flush on ground plane (y = 0) and centered on X/Z
  sceneRoot.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(sceneRoot);
  const rawCenter = rawBox.getCenter(new THREE.Vector3());

  sceneRoot.position.x -= rawCenter.x;
  sceneRoot.position.z -= rawCenter.z;
  sceneRoot.position.y -= rawBox.min.y;
  sceneRoot.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(sceneRoot);
  const finalCenter = finalBox.getCenter(new THREE.Vector3());
  const finalSize = finalBox.getSize(new THREE.Vector3());

  const wheelsPresent = Boolean(frontLeft && frontRight && rearLeft && rearRight);

  return {
    root: sceneRoot,
    body,
    hood: null,
    engine: null,
    rearHatch: null,
    interior,
    steeringWheel,
    wheels: {
      frontLeft,
      frontRight,
      rearLeft,
      rearRight,
    },
    doors: {
      left: null,
      right: null,
    },
    headlights,
    taillights,
    capabilities: {
      canRotateWheels: wheelsPresent,
      canSteerFrontWheels: Boolean(frontLeft?.steerPivot && frontRight?.steerPivot),
      canOpenHood: false,
      hasEngineBay: false,
      canOpenDoors: false,
      hasCockpit: false,
      canControlHeadlights: headlights.length > 0 || taillights.length > 0,
    },
    missingExpectedNodes: ["BodyHood", "Engine", "BodyDoorLColor1", "BodyDoorRColor1"],
    boundingBox: {
      size: [finalSize.x, finalSize.y, finalSize.z],
      center: [finalCenter.x, finalCenter.y, finalCenter.z],
    },
  };
}

/**
 * Vehicle-independent helper to apply wheel rolling and front-wheel steering
 * regardless of the underlying asset's local coordinate axes.
 */
export function applyVehicleWheelMotion(
  rig: VehicleRig | null,
  vehicleId: SignatureVehicleId,
  rollRadians: number,
  steerRadians: number
): void {
  if (!rig) {
    return;
  }

  const allWheels = [
    rig.wheels.frontLeft,
    rig.wheels.frontRight,
    rig.wheels.rearLeft,
    rig.wheels.rearRight,
  ];
  const frontWheels = [rig.wheels.frontLeft, rig.wheels.frontRight];

  if (vehicleId === "used-car") {
    for (const wheel of allWheels) {
      if (wheel) wheel.rollPivot.rotation.z = rollRadians;
    }
    for (const front of frontWheels) {
      if (front?.steerPivot) front.steerPivot.rotation.y = steerRadians;
    }
    return;
  }

  for (const wheel of allWheels) {
    if (wheel) wheel.rollPivot.rotation.x = rollRadians;
  }
  for (const front of frontWheels) {
    if (front?.steerPivot) front.steerPivot.rotation.z = steerRadians;
  }
}

/**
 * Inspects a loaded CarConcept glTF scene, normalizes ground alignment & pivots,
 * and returns a typed VehicleRig with explicit capabilities.
 */
export function buildVehicleRig(sceneRoot: THREE.Group): VehicleRig {
  sceneRoot.updateMatrixWorld(true);

  const missingExpectedNodes: string[] = [];
  const findNode = (name: string): THREE.Object3D | null => {
    const found = sceneRoot.getObjectByName(name) ?? null;
    if (!found) {
      missingExpectedNodes.push(name);
    }
    return found;
  };

  const body = findNode(EXPECTED_NODE_MAP.body);
  const hood = findNode(EXPECTED_NODE_MAP.hood);
  const engine = findNode(EXPECTED_NODE_MAP.engine);
  const rearHatch = findNode(EXPECTED_NODE_MAP.rearHatch);
  const leftDoor = findNode(EXPECTED_NODE_MAP.leftDoor);
  const rightDoor = findNode(EXPECTED_NODE_MAP.rightDoor);
  const headlightsNode = findNode(EXPECTED_NODE_MAP.headlights);
  const taillightsNode = findNode(EXPECTED_NODE_MAP.taillights);
  const interior = findNode(EXPECTED_NODE_MAP.interior);
  const steeringWheel = findNode(EXPECTED_NODE_MAP.steeringWheel);

  if (headlightsNode && body && headlightsNode.parent === hood) {
    body.attach(headlightsNode);
  }

  const frontLeft = createWheelPivot(findNode(EXPECTED_NODE_MAP.frontLeftWheel), body, true);
  const frontRight = createWheelPivot(findNode(EXPECTED_NODE_MAP.frontRightWheel), body, true);
  const rearLeft = createWheelPivot(findNode(EXPECTED_NODE_MAP.rearLeftWheel), body, false);
  const rearRight = createWheelPivot(findNode(EXPECTED_NODE_MAP.rearRightWheel), body, false);

  sceneRoot.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(sceneRoot);
  const rawCenter = rawBox.getCenter(new THREE.Vector3());

  sceneRoot.position.x -= rawCenter.x;
  sceneRoot.position.z -= rawCenter.z;
  sceneRoot.position.y -= rawBox.min.y;
  sceneRoot.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(sceneRoot);
  const finalCenter = finalBox.getCenter(new THREE.Vector3());
  const finalSize = finalBox.getSize(new THREE.Vector3());

  const headlights = headlightsNode ? [headlightsNode] : [];
  const taillights = taillightsNode ? [taillightsNode] : [];
  const wheelsPresent = Boolean(frontLeft && frontRight && rearLeft && rearRight);

  const capabilities: VehicleCapabilities = {
    canRotateWheels: wheelsPresent,
    canSteerFrontWheels: Boolean(frontLeft?.steerPivot && frontRight?.steerPivot),
    canOpenHood: Boolean(hood),
    hasEngineBay: Boolean(engine),
    canOpenDoors: Boolean(leftDoor && rightDoor),
    hasCockpit: Boolean(interior && steeringWheel),
    canControlHeadlights: headlights.length > 0 || taillights.length > 0,
  };

  return {
    root: sceneRoot,
    body,
    hood,
    engine,
    rearHatch,
    interior,
    steeringWheel,
    wheels: {
      frontLeft,
      frontRight,
      rearLeft,
      rearRight,
    },
    doors: {
      left: leftDoor,
      right: rightDoor,
    },
    headlights,
    taillights,
    capabilities,
    missingExpectedNodes,
    boundingBox: {
      size: [finalSize.x, finalSize.y, finalSize.z],
      center: [finalCenter.x, finalCenter.y, finalCenter.z],
    },
  };
}

import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { buildUsedCarRig, buildVehicleRig } from "@/components/three/vehicle/VehicleRig";
import type { VehicleAssetManifest } from "@/components/three/vehicle/vehicleAsset.types";

function createMockCarScene(): THREE.Group {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.name = "BodyUnderside";
  root.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.2));
  hood.name = "BodyHood";
  const headlights = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1));
  headlights.name = "BodyHeadlights";
  hood.add(headlights);
  body.add(hood);

  const simpleNodes = [
    "Engine",
    "BodyRearPanelsColor1",
    "BodyDoorLColor1",
    "BodyDoorRColor1",
    "BodyTaillights",
    "InteriorDashMid",
    "InteriorSteeringCylinder",
    "WheelFrontL",
    "WheelFrontR",
    "WheelRearL",
    "WheelRearR",
  ];

  for (const name of simpleNodes) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4));
    mesh.name = name;
    body.add(mesh);
  }

  return root;
}

describe("VehicleRig & Manifest", () => {
  it("validates the runtime vehicle manifest and asset file presence", () => {
    const manifestPath = path.resolve(
      process.cwd(),
      "public/models/signature-car/manifest.json"
    );
    const glbPath = path.resolve(process.cwd(), "public/models/signature-car/car.glb");

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(glbPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as VehicleAssetManifest;
    expect(manifest.runtimeFileSizeBytes).toBeGreaterThan(1_000_000);
    expect(manifest.geometryStats.meshes).toBe(97);
    expect(manifest.materialStats.variants).toContain("Torched Graphite");
  });

  it("maps logical CarConcept nodes, detaches headlights from hood, and reports capabilities", () => {
    const scene = createMockCarScene();
    const rig = buildVehicleRig(scene);

    expect(rig.missingExpectedNodes).toEqual([]);
    expect(rig.capabilities).toEqual({
      canRotateWheels: true,
      canSteerFrontWheels: true,
      canOpenHood: true,
      hasEngineBay: true,
      canOpenDoors: true,
      hasCockpit: true,
      canControlHeadlights: true,
    });
    expect(rig.headlights[0]?.parent).toBe(rig.body);
    expect(rig.wheels.frontLeft?.steerPivot).not.toBeNull();
    expect(rig.wheels.rearLeft?.steerPivot).toBeNull();
  });

  it("reports missing nodes and sets unsupported capabilities to false", () => {
    const partial = new THREE.Group();
    const body = new THREE.Group();
    body.name = "BodyUnderside";
    partial.add(body);

    const rig = buildVehicleRig(partial);
    expect(rig.missingExpectedNodes).toContain("BodyHood");
    expect(rig.missingExpectedNodes).toContain("Engine");
    expect(rig.capabilities.canOpenHood).toBe(false);
    expect(rig.capabilities.hasEngineBay).toBe(false);
    expect(rig.capabilities.canOpenDoors).toBe(false);
    expect(rig.capabilities.canRotateWheels).toBe(false);
    expect(rig.capabilities.hasCockpit).toBe(false);
  });

  it("validates used-car manifest, GLB presence, and buildUsedCarRig capabilities", () => {
    const manifestPath = path.resolve(
      process.cwd(),
      "public/models/used-car/manifest.json"
    );
    const glbPath = path.resolve(process.cwd(), "public/models/used-car/car.glb");
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(glbPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as VehicleAssetManifest;
    expect(manifest.license).toContain("CC0");
    expect(manifest.runtimeFileSizeBytes).toBe(1774388);

    const mockUsedRoot = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 4.2));
    shell.name = "Watertight 14-station body shell";
    mockUsedRoot.add(shell);
    for (const suffix of ["", ".001", ".002", ".003"]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12));
      tire.name = `107 reused Sculpted_tyre${suffix}`;
      mockUsedRoot.add(tire);
    }

    const rig = buildUsedCarRig(mockUsedRoot);
    expect(rig.capabilities.canRotateWheels).toBe(true);
    expect(rig.capabilities.canSteerFrontWheels).toBe(true);
    expect(rig.capabilities.canOpenHood).toBe(false);
    expect(rig.capabilities.hasEngineBay).toBe(false);
    expect(rig.capabilities.canOpenDoors).toBe(false);
  });
});

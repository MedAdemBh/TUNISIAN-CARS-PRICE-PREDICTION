import gsap from "gsap";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { CAMERA_PRESETS } from "@/config/stages";

export interface DriftStateRef {
  active: boolean;
  wheelRollRad: number;
  steerDeg: number;
  smokeIntensity: number;
  headlightsOn: boolean;
}

interface DriftTimelineOptions {
  motionGroup: THREE.Group;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControlsImpl | null;
  driftState: DriftStateRef;
  onComplete: () => void;
}

/**
 * Scripted, physically-inspired drifting entrance timeline (~3.8s total).
 * Mutates Three.js refs and `driftState` directly without per-frame React state updates.
 */
export function createDriftEntranceTimeline({
  motionGroup,
  camera,
  controls,
  driftState,
  onComplete,
}: DriftTimelineOptions): gsap.core.Timeline {
  // Cap single-frame shader-compile spikes at 120ms so slow GPUs still play all drift stages
  gsap.ticker.lagSmoothing(400, 120);

  gsap.killTweensOf(motionGroup.position);
  gsap.killTweensOf(motionGroup.rotation);
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(driftState);
  if (controls) {
    gsap.killTweensOf(controls.target);
  }

  const exterior = CAMERA_PRESETS.exterior;

  // Initial entry pose (right-rear approach, framed inside wide studio view)
  motionGroup.position.set(5.4, 0, -4.6);
  motionGroup.rotation.set(0.015, -0.55, 0.01);

  camera.position.set(5.4, 1.75, 5.4);
  camera.fov = exterior.fov;
  camera.updateProjectionMatrix();
  if (controls) {
    controls.target.set(2.2, 0.55, -1.8);
    controls.update();
  }

  driftState.active = true;
  driftState.wheelRollRad = 0;
  driftState.steerDeg = 0;
  driftState.smokeIntensity = 0;
  driftState.headlightsOn = false;

  const tl = gsap.timeline({
    onComplete: () => {
      resetMotionGroupToParked(motionGroup, driftState);
      onComplete();
    },
  });

  // 1. Entry & approach (0 -> 1.15s)
  tl.to(
    motionGroup.position,
    {
      x: 2.35,
      z: -2.1,
      duration: 1.15,
      ease: "power1.in",
    },
    0
  )
    .to(
      motionGroup.rotation,
      {
        y: 0.44, // Initiate controlled rear slip angle
        z: 0.026, // Subtle lateral suspension body roll
        x: -0.008,
        duration: 1.15,
        ease: "power2.inOut",
      },
      0
    )
    .to(
      driftState,
      {
        wheelRollRad: 18,
        steerDeg: -26, // Natural countersteer opposite to yaw slip
        smokeIntensity: 0.78,
        duration: 1.15,
        ease: "power1.in",
      },
      0
    );

  // 2. Controlled sideways drift & deceleration (1.15 -> 2.65s)
  tl.to(
    motionGroup.position,
    {
      x: 0.12,
      z: -0.1,
      duration: 1.5,
      ease: "power2.out",
    },
    1.15
  )
    .to(
      motionGroup.rotation,
      {
        y: 0.14,
        z: 0.014,
        x: 0.012, // Subtle braking weight transfer
        duration: 1.5,
        ease: "power2.out",
      },
      1.15
    )
    .to(
      driftState,
      {
        wheelRollRad: 29,
        steerDeg: -12,
        smokeIntensity: 0.55,
        duration: 1.5,
        ease: "power2.out",
      },
      1.15
    );

  // 3. Final straighten, suspension settle & stop (2.65 -> 3.8s)
  tl.to(
    motionGroup.position,
    {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.15,
      ease: "power3.out",
    },
    2.65
  )
    .to(
      motionGroup.rotation,
      {
        x: 0,
        y: 0,
        z: 0,
        duration: 1.15,
        ease: "elastic.out(1, 0.75)", // Subtle suspension rebound settle
      },
      2.65
    )
    .to(
      driftState,
      {
        wheelRollRad: 32,
        steerDeg: 0,
        smokeIntensity: 0,
        duration: 1.05,
        ease: "power3.out",
      },
      2.65
    )
    .call(
      () => {
        driftState.headlightsOn = true;
      },
      undefined,
      3.35
    );

  // Synchronized camera tracking into exterior preset
  tl.to(
    camera.position,
    {
      x: exterior.position[0],
      y: exterior.position[1],
      z: exterior.position[2],
      duration: 3.7,
      ease: "power2.inOut",
    },
    0
  );

  if (controls) {
    tl.to(
      controls.target,
      {
        x: exterior.target[0],
        y: exterior.target[1],
        z: exterior.target[2],
        duration: 3.5,
        ease: "power2.inOut",
        onUpdate: () => {
          controls.update();
        },
      },
      0
    );
  }

  return tl;
}

export function resetMotionGroupToParked(
  motionGroup: THREE.Group | null,
  driftState: DriftStateRef
): void {
  if (motionGroup) {
    motionGroup.position.set(0, 0, 0);
    motionGroup.rotation.set(0, 0, 0);
  }
  driftState.active = false;
  driftState.steerDeg = 0;
  driftState.smokeIntensity = 0;
  driftState.headlightsOn = true;
}

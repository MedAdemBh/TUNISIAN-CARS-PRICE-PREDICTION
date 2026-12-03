import gsap from "gsap";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { CameraPreset } from "@/types/vehicle";

interface TransitionOptions {
  camera: THREE.PerspectiveCamera;
  controls: OrbitControlsImpl | null;
  preset: CameraPreset;
  reducedMotion: boolean;
  onStart?: () => void;
  onComplete?: () => void;
}

/**
 * Deterministic, interruptible GSAP camera transition between named presets.
 * Kills any active camera/target tweens before scheduling a new timeline.
 */
export function transitionCameraToPreset({
  camera,
  controls,
  preset,
  reducedMotion,
  onStart,
  onComplete,
}: TransitionOptions): gsap.core.Timeline | null {
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(camera);
  if (controls) {
    gsap.killTweensOf(controls.target);
  }

  const [px, py, pz] = preset.position;
  const [tx, ty, tz] = preset.target;

  if (reducedMotion) {
    camera.position.set(px, py, pz);
    camera.fov = preset.fov;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.set(tx, ty, tz);
      controls.update();
    } else {
      camera.lookAt(tx, ty, tz);
    }
    onComplete?.();
    return null;
  }

  const timeline = gsap.timeline({
    defaults: { duration: 1.05, ease: "power3.inOut" },
    onStart,
    onComplete,
  });

  timeline.to(
    camera.position,
    {
      x: px,
      y: py,
      z: pz,
    },
    0
  );

  timeline.to(
    camera,
    {
      fov: preset.fov,
      onUpdate: () => {
        camera.updateProjectionMatrix();
      },
    },
    0
  );

  if (controls) {
    timeline.to(
      controls.target,
      {
        x: tx,
        y: ty,
        z: tz,
        onUpdate: () => {
          controls.update();
        },
      },
      0
    );
  } else {
    const lookTarget = new THREE.Vector3(tx, ty, tz);
    timeline.eventCallback("onUpdate", () => {
      camera.lookAt(lookTarget);
    });
  }

  return timeline;
}

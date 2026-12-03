"use client";

import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { transitionCameraToPreset } from "@/animations/cameraTimeline";
import {
  createDriftEntranceTimeline,
  type DriftStateRef,
  resetMotionGroupToParked,
} from "@/animations/driftTimeline";
import { CAMERA_PRESETS } from "@/config/stages";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useExperienceStore } from "@/stores/useExperienceStore";

interface CameraRigProps {
  vehicleMotionRef: RefObject<THREE.Group | null>;
  driftStateRef: RefObject<DriftStateRef>;
}

export function CameraRig({ vehicleMotionRef, driftStateRef }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const driftTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const { camera } = useThree();
  const cameraPresetId = useExperienceStore((s) => s.cameraPreset);
  const cameraResetNonce = useExperienceStore((s) => s.cameraResetNonce);
  const autoRotate = useExperienceStore((s) => s.autoRotate);
  const isTransitioning = useExperienceStore((s) => s.isTransitioning);
  const introPlaying = useExperienceStore((s) => s.introPlaying);
  const introCompleted = useExperienceStore((s) => s.introCompleted);
  const assetStatus = useExperienceStore((s) => s.assetStatus);
  const completeIntro = useExperienceStore((s) => s.completeIntro);
  const skipIntro = useExperienceStore((s) => s.skipIntro);
  const setTransitioning = useExperienceStore((s) => s.setTransitioning);
  const reducedMotion = usePrefersReducedMotion();

  // One-shot drifting entrance animation on initial mount
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) {
      return;
    }

    if (!introPlaying) {
      if (driftTimelineRef.current) {
        driftTimelineRef.current.kill();
        driftTimelineRef.current = null;
      }
      resetMotionGroupToParked(vehicleMotionRef.current, driftStateRef.current);
      if (controlsRef.current) {
        controlsRef.current.enabled = true;
      }
      return;
    }

    if (introCompleted) {
      return;
    }

    if (reducedMotion) {
      resetMotionGroupToParked(vehicleMotionRef.current, driftStateRef.current);
      skipIntro();
      return;
    }

    if (assetStatus !== "ready") {
      return;
    }

    const motionGroup = vehicleMotionRef.current;
    if (!motionGroup || driftTimelineRef.current) {
      return;
    }

    const controls = controlsRef.current;
    const driftState = driftStateRef.current;
    if (controls) {
      controls.enabled = false;
    }

    // Place vehicle at initial entry pose immediately so it doesn't flash at origin before rAF
    motionGroup.position.set(6.4, 0, -5.8);
    motionGroup.rotation.set(0.015, -0.55, 0.01);

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;

    // Wait 2 animation frames so initial WebGL shader compilation finishes before timeline starts
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (cancelled) {
          return;
        }
        const timeline = createDriftEntranceTimeline({
          motionGroup,
          camera,
          controls,
          driftState,
          onComplete: () => {
            driftTimelineRef.current = null;
            if (controlsRef.current) {
              controlsRef.current.enabled = true;
            }
            completeIntro();
          },
        });
        driftTimelineRef.current = timeline;
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (driftTimelineRef.current) {
        driftTimelineRef.current.kill();
        driftTimelineRef.current = null;
      }
      resetMotionGroupToParked(motionGroup, driftState);
      if (controls) {
        controls.enabled = true;
      }
    };
  }, [
    assetStatus,
    camera,
    completeIntro,
    driftStateRef,
    introCompleted,
    introPlaying,
    reducedMotion,
    skipIntro,
    vehicleMotionRef,
  ]);

  // Field-driven & preset camera transitions (blocked while intro is active)
  useEffect(() => {
    if (introPlaying) {
      return;
    }
    if (!(camera instanceof THREE.PerspectiveCamera)) {
      return;
    }

    const controls = controlsRef.current;
    if (controls) {
      controls.enabled = false;
    }

    const preset = CAMERA_PRESETS[cameraPresetId];
    const timeline = transitionCameraToPreset({
      camera,
      controls,
      preset,
      reducedMotion,
      onStart: () => setTransitioning(true),
      onComplete: () => {
        setTransitioning(false);
        if (controlsRef.current) {
          controlsRef.current.enabled = true;
        }
      },
    });

    return () => {
      timeline?.kill();
      setTransitioning(false);
      if (controls) {
        controls.enabled = true;
      }
    };
  }, [camera, cameraPresetId, cameraResetNonce, introPlaying, reducedMotion, setTransitioning]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      autoRotate={autoRotate && !reducedMotion && !isTransitioning && !introPlaying}
      autoRotateSpeed={1.2}
      minDistance={2.2}
      maxDistance={9.5}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.04}
    />
  );
}

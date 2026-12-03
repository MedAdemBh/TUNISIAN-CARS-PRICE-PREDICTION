"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DriftStateRef } from "@/animations/driftTimeline";

interface TireSmokeProps {
  driftStateRef: React.MutableRefObject<DriftStateRef>;
  vehicleMotionRef: React.MutableRefObject<THREE.Group | null>;
}

const PUFF_COUNT = 14;

/**
 * Restrained pale-grey tire smoke wisps emitted near the rear tires during drift.
 * Uses a single soft radial CanvasTexture on Sprites; zero React state updates per frame.
 */
export function TireSmoke({ driftStateRef, vehicleMotionRef }: TireSmokeProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const puffData = useMemo(
    () =>
      Array.from({ length: PUFF_COUNT }, (_, i) => ({
        phase: i / PUFF_COUNT,
        side: i % 2 === 0 ? -0.78 : 0.78,
        driftX: ((i * 37) % 100) / 100 - 0.5,
      })),
    []
  );

  const smokeTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
      grad.addColorStop(0, "rgba(210, 214, 218, 0.55)");
      grad.addColorStop(0.55, "rgba(220, 224, 228, 0.22)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      smokeTexture.dispose();
    };
  }, [smokeTexture]);

  useFrame((state) => {
    const group = groupRef.current;
    const motionGroup = vehicleMotionRef.current;
    if (!group || !motionGroup) {
      return;
    }

    const intensity = driftStateRef.current.smokeIntensity;
    group.visible = driftStateRef.current.active && intensity > 0.02;
    if (!group.visible) {
      return;
    }

    group.position.copy(motionGroup.position);
    group.rotation.y = motionGroup.rotation.y;

    const t = state.clock.elapsedTime * 1.4;
    group.children.forEach((child, idx) => {
      const sprite = child as THREE.Sprite;
      const meta = puffData[idx];
      if (!meta || !(sprite.material instanceof THREE.SpriteMaterial)) {
        return;
      }
      const life = (t + meta.phase) % 1;
      sprite.position.set(
        meta.side + meta.driftX * life * 0.65,
        0.18 + life * 0.48,
        -1.38 - life * 1.35
      );
      const scale = 0.45 + life * 1.15;
      sprite.scale.set(scale, scale, 1);
      sprite.material.opacity = Math.sin(life * Math.PI) * intensity * 0.36;
    });
  });

  return (
    <group ref={groupRef} visible={false}>
      {puffData.map((_, idx) => (
        <sprite key={idx}>
          <spriteMaterial
            map={smokeTexture}
            transparent
            depthWrite={false}
            opacity={0}
          />
        </sprite>
      ))}
    </group>
  );
}

"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { CanvasErrorBoundary } from "@/components/three/CanvasErrorBoundary";
import { StudioScene } from "@/components/three/StudioScene";
import { getDictionary } from "@/config/i18n";
import { CAMERA_PRESETS } from "@/config/stages";
import { GRAPHICS_PRESETS } from "@/config/theme";
import { detectWebGLSupport } from "@/lib/webgl";
import { useExperienceStore } from "@/stores/useExperienceStore";

function ViewportFallback({ title, body }: { title: string; body: string }) {
  return (
    <div
      role="region"
      aria-label={title}
      className="flex h-full w-full items-center justify-center bg-[#FFFFFF] px-6"
    >
      <div className="max-w-md border border-[#D1D1D1] bg-[#F7F7F7] p-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#777777]">
          Accessible 2D View
        </p>
        <h2 className="mt-2 text-xl font-medium text-[#111111]">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#777777]">{body}</p>
      </div>
    </div>
  );
}

export function PersistentCanvas() {
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const webglStatus = useExperienceStore((s) => s.webglStatus);
  const simplified2DMode = useExperienceStore((s) => s.simplified2DMode);
  const locale = useExperienceStore((s) => s.locale);
  const setWebGLStatus = useExperienceStore((s) => s.setWebGLStatus);

  const canvasCleanupRef = useRef<(() => void) | null>(null);
  const dict = getDictionary(locale);
  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const initialCamera = CAMERA_PRESETS.exterior;

  useEffect(() => {
    if (simplified2DMode) {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
      return;
    }

    const supported = detectWebGLSupport();
    setWebGLStatus(supported ? "ready" : "unavailable");
  }, [simplified2DMode, setWebGLStatus]);

  useEffect(() => {
    return () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  if (simplified2DMode || webglStatus === "unavailable" || webglStatus === "error") {
    return (
      <ViewportFallback
        title={dict.webglUnavailableTitle}
        body={dict.webglUnavailableBody}
      />
    );
  }

  return (
    <CanvasErrorBoundary
      onError={() => setWebGLStatus("error")}
      fallback={
        <ViewportFallback
          title={dict.webglUnavailableTitle}
          body={dict.webglUnavailableBody}
        />
      }
    >
      <div className="h-full w-full" aria-label="Persistent 3D Automotive Viewport">
        <Canvas
          shadows={preset.shadows}
          dpr={preset.dpr}
          camera={{
            position: initialCamera.position,
            fov: initialCamera.fov,
            near: 0.1,
            far: 100,
          }}
          gl={{
            antialias: preset.antialias,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            setWebGLStatus("ready");
            const handleContextLost = (event: Event) => {
              event.preventDefault();
              if (!useExperienceStore.getState().simplified2DMode) {
                setWebGLStatus("error");
              }
            };
            gl.domElement.addEventListener("webglcontextlost", handleContextLost);
            canvasCleanupRef.current = () => {
              gl.domElement.removeEventListener("webglcontextlost", handleContextLost);
            };
          }}
        >
          <StudioScene />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}

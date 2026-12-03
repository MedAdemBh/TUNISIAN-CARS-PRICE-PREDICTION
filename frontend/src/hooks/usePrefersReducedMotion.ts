"use client";

import { useSyncExternalStore } from "react";
import { useExperienceStore } from "@/stores/useExperienceStore";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => mediaQuery.removeEventListener("change", onStoreChange);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Resolves effective reduced-motion preference from OS media query or explicit user override.
 */
export function usePrefersReducedMotion(): boolean {
  const override = useExperienceStore((s) => s.reducedMotionOverride);
  const systemPrefers = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return override ?? systemPrefers;
}

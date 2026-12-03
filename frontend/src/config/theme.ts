/**
 * Canonical monochromatic palette & Three.js studio tokens.
 * Mirrors src/styles/tokens.css for WebGL / Canvas consumers.
 */
export const THEME_COLORS = {
  white: "#FFFFFF",
  offWhite: "#F7F7F7",
  lightGrey: "#E5E5E5",
  borderGrey: "#D1D1D1",
  secondaryText: "#777777",
  primaryText: "#111111",
  black: "#000000",
  success: "#38852D",
  error: "#B91C1C",
} as const;

export const GRAPHICS_PRESETS = {
  low: {
    dpr: [1, 1] as [number, number],
    shadows: false,
    antialias: false,
  },
  medium: {
    dpr: [1, 1.5] as [number, number],
    shadows: true,
    antialias: true,
  },
  high: {
    dpr: [1, 2] as [number, number],
    shadows: true,
    antialias: true,
  },
} as const;

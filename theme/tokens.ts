/**
 * KhaaoNow Delivery design tokens — the single source for colours, radius
 * and spacing. Mirrored into tailwind.config.js so `className` and inline
 * styles use the same values. Brand is the logo red; primary actions
 * are red with white text (high contrast outdoors in sunlight).
 */
export const color = {
  brand: "#C8431A",
  brandDark: "#9F3413",
  brandSoft: "#FBE6DE",
  gold: "#F2B33D",
  ink: "#17120E",
  inkSoft: "#40362F",
  muted: "#6E6259",
  faint: "#A89C92",
  line: "#EDE6DC",
  canvas: "#FBF7F1",
  surface: "#FFFFFF",
  success: "#2B7A39",
  successSoft: "#E3F2E5",
  danger: "#B3261E",
  dangerSoft: "#FCE4E2",
  warning: "#9A5B00",
  warningSoft: "#FDF1D8",
  info: "#2563EB",
  infoSoft: "#DBEAFE",
  overlay: "rgba(20,12,8,0.55)",
} as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Minimum touch target for riders using the app on the move / with gloves. */
export const TOUCH = 52;

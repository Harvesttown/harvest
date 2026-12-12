// Harvesttown colour themes. Plain values (no React Native or web imports),
// so the roaster app and the admin site can both use them.

export interface ThemeColors {
  /** Page background. */
  bg: string;
  /** Cards and panels. */
  surface: string;
  /** Raised elements on a card: inputs, segmented controls, bar tracks. */
  surface2: string;
  /** Borders and dividers. */
  line: string;
  /** Main text. */
  ink: string;
  /** Secondary text. */
  muted: string;
  /** Brand accent: primary buttons, active tab, progress bars. */
  accent: string;
  /** Text on the accent colour. */
  accentInk: string;
  /** Status colours: text colour and its tag background. */
  amber: string;
  amberBg: string;
  sky: string;
  skyBg: string;
  leaf: string;
  leafBg: string;
  danger: string;
  dangerBg: string;
}

export interface Theme {
  name: ThemeName;
  label: string;
  colors: ThemeColors;
}

export type ThemeName = "harvest" | "midnight";

/** From the mockups in docs/: warm dark greys with a mint accent. */
const harvest: Theme = {
  name: "harvest",
  label: "Harvest",
  colors: {
    bg: "#13110f",
    surface: "#1d1b18",
    surface2: "#282520",
    line: "#36322c",
    ink: "#f3eee6",
    muted: "#a7a197",
    accent: "#8fd3b0",
    accentInk: "#0f2a1e",
    amber: "#f0b48a",
    amberBg: "#3a2619",
    sky: "#9ec5ff",
    skyBg: "#1b2738",
    leaf: "#8fd3b0",
    leafBg: "#1b3326",
    danger: "#f28b82",
    dangerBg: "#3a1d1b",
  },
};

/** Midnight blue variant: same layout and accent, cooler night-sky greys. */
const midnight: Theme = {
  name: "midnight",
  label: "Midnight",
  colors: {
    bg: "#0b1220",
    surface: "#131c2e",
    surface2: "#1c2740",
    line: "#2a3652",
    ink: "#e9eefb",
    muted: "#9aa8c7",
    accent: "#8fd3b0",
    accentInk: "#0f2a1e",
    amber: "#f4b98f",
    amberBg: "#3b2a22",
    sky: "#a8ccff",
    skyBg: "#1a2c4a",
    leaf: "#8fd3b0",
    leafBg: "#173326",
    danger: "#f5928a",
    dangerBg: "#3d1f26",
  },
};

export const themes: Record<ThemeName, Theme> = { harvest, midnight };

/** The mockups' theme is the default; Midnight is an option in Account. */
export const defaultThemeName: ThemeName = "harvest";

export function isThemeName(value: unknown): value is ThemeName {
  return value === "harvest" || value === "midnight";
}

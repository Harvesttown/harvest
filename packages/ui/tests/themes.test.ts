import { describe, expect, it } from "vitest";
import { contrastRatio, type ThemeColors, themes } from "../src";

// Every text colour must be readable on every background it's used on
// (WCAG AA: 4.5:1 for text).
const TEXT_PAIRS: [keyof ThemeColors, keyof ThemeColors][] = [
  ["ink", "bg"],
  ["ink", "surface"],
  ["ink", "surface2"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["muted", "surface2"],
  ["accentInk", "accent"],
  ["accent", "bg"],
  ["accent", "surface"],
  ["amber", "amberBg"],
  ["sky", "skyBg"],
  ["leaf", "leafBg"],
  ["danger", "dangerBg"],
  ["danger", "surface"],
  ["danger", "bg"], // field errors under inputs
  ["ink", "line"], // selected segment (Fixed price | C + differential)
  ["accent", "surface2"],
];

describe("contrastRatio", () => {
  it("matches known values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });
});

describe.each(Object.values(themes))("$label theme", (theme) => {
  it.each(TEXT_PAIRS)("%s text on %s is readable (4.5:1 or more)", (fg, bg) => {
    expect(contrastRatio(theme.colors[fg], theme.colors[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it("has every colour as a 6-digit hex value", () => {
    for (const value of Object.values(theme.colors)) {
      expect(value).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

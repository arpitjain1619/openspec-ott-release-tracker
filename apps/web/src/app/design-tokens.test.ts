import { describe, expect, it } from 'vitest';

import {
  COLOR_TOKENS,
  type ColorToken,
  type HexColor,
  paletteVariables,
  type PaletteName,
  themePalettes,
} from '../../tailwind.config';

const WCAG_AA_NORMAL_TEXT = 4.5;
const WCAG_AA_LARGE_OR_NON_TEXT = 3;
const PALETTE_NAMES: readonly PaletteName[] = ['light', 'dark'];

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: HexColor): number {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    channelLuminance(Number.parseInt(hex.slice(start, start + 2), 16)),
  ) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: HexColor, background: HexColor): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (first, second) => second - first,
  ) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

const NORMAL_TEXT_PAIRS: readonly (readonly [ColorToken, ColorToken])[] = [
  ['ink', 'canvas'],
  ['muted', 'canvas'],
  ['ink', 'surface'],
  ['muted', 'surface'],
  ['muted', 'placeholder'],
  ['placeholder-ink', 'placeholder'],
  ['placeholder-ink', 'placeholder-deep'],
  ['on-accent', 'accent-strong'],
  ['ink', 'chrome'],
];

// The focus ring is non-text; accent text is only used for the large bold app name.
const LARGE_OR_NON_TEXT_PAIRS: readonly (readonly [ColorToken, ColorToken])[] = [
  ['accent', 'canvas'],
  ['accent', 'chrome'],
];

describe.each(PALETTE_NAMES)('%s palette', (paletteName) => {
  const palette = themePalettes[paletteName];

  it.each(NORMAL_TEXT_PAIRS)('%s text on %s meets WCAG AA contrast', (foreground, background) => {
    expect(contrastRatio(palette[foreground], palette[background])).toBeGreaterThanOrEqual(
      WCAG_AA_NORMAL_TEXT,
    );
  });

  it.each(LARGE_OR_NON_TEXT_PAIRS)('%s on %s meets the 3:1 minimum', (foreground, background) => {
    expect(contrastRatio(palette[foreground], palette[background])).toBeGreaterThanOrEqual(
      WCAG_AA_LARGE_OR_NON_TEXT,
    );
  });
});

describe('theme variables', () => {
  it('defines every token in both palettes', () => {
    for (const name of PALETTE_NAMES) {
      expect(Object.keys(themePalettes[name]).sort()).toEqual([...COLOR_TOKENS].sort());
    }
  });

  it('emits space-separated RGB channels so opacity modifiers work', () => {
    expect(paletteVariables(themePalettes.dark)['--color-accent']).toBe('229 9 20');
  });
});

import { describe, expect, it } from 'vitest';

import { colorTokens } from '../../tailwind.config';

const WCAG_AA_NORMAL_TEXT = 4.5;
const WCAG_AA_NON_TEXT = 3;

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    channelLuminance(Number.parseInt(hex.slice(start, start + 2), 16)),
  ) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (first, second) => second - first,
  ) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

describe('colour tokens', () => {
  it.each([
    ['ink', 'canvas'],
    ['muted', 'canvas'],
    ['ink', 'surface'],
    ['placeholder-ink', 'placeholder'],
    ['ink', 'accent-strong'],
    ['muted', 'surface'],
  ] as const)('%s text on %s meets WCAG AA contrast', (foreground, background) => {
    expect(contrastRatio(colorTokens[foreground], colorTokens[background])).toBeGreaterThanOrEqual(
      WCAG_AA_NORMAL_TEXT,
    );
  });

  it('accent focus ring on canvas meets the non-text contrast minimum', () => {
    expect(contrastRatio(colorTokens.accent, colorTokens.canvas)).toBeGreaterThanOrEqual(
      WCAG_AA_NON_TEXT,
    );
  });
});

import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

import { DARK_THEME_CLASS } from './src/app/theme/theme';

/** Design tokens. Components use these names only, never raw hex or px values. */
export const COLOR_TOKENS = [
  'canvas',
  'surface',
  'ink',
  'muted',
  'accent',
  'accent-strong',
  'on-accent',
  'chrome',
  'placeholder',
  'placeholder-deep',
  'placeholder-ink',
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];
export type HexColor = `#${string}`;
export type Palette = Readonly<Record<ColorToken, HexColor>>;
export type PaletteName = 'light' | 'dark';

/** Both themes define every token; a missing key fails typecheck. */
export const themePalettes: Readonly<Record<PaletteName, Palette>> = {
  dark: {
    canvas: '#141414',
    surface: '#1f1f1f',
    ink: '#ffffff',
    muted: '#b3b3b3',
    accent: '#e50914',
    'accent-strong': '#b20710',
    'on-accent': '#ffffff',
    chrome: '#000000',
    placeholder: '#2f2f2f',
    'placeholder-deep': '#000000',
    'placeholder-ink': '#e5e5e5',
  },
  light: {
    canvas: '#f5f5f5',
    surface: '#ffffff',
    ink: '#141414',
    muted: '#595959',
    accent: '#e50914',
    'accent-strong': '#b20710',
    'on-accent': '#ffffff',
    chrome: '#ffffff',
    placeholder: '#e5e5e5',
    'placeholder-deep': '#c4c4c4',
    'placeholder-ink': '#262626',
  },
};

const HEX_CHANNEL_STARTS = [1, 3, 5] as const;
const HEX_RADIX = 16;
const HEX_CHANNEL_LENGTH = 2;

/** "#e50914" -> "229 9 20": space-separated channels keep `bg-canvas/80` working. */
export function toChannels(hex: HexColor): string {
  return HEX_CHANNEL_STARTS.map((start) =>
    Number.parseInt(hex.slice(start, start + HEX_CHANNEL_LENGTH), HEX_RADIX),
  ).join(' ');
}

export function cssVariableName(token: ColorToken): string {
  return `--color-${token}`;
}

export function paletteVariables(palette: Palette): Record<string, string> {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [cssVariableName(token), toChannels(palette[token])]),
  );
}

const themeVariablesPlugin = plugin((api) => {
  api.addBase({
    ':root': { ...paletteVariables(themePalettes.light), colorScheme: 'light' },
    [`:root.${DARK_THEME_CLASS}`]: {
      ...paletteVariables(themePalettes.dark),
      colorScheme: 'dark',
    },
  });
});

const themedColors = Object.fromEntries(
  COLOR_TOKENS.map((token) => [token, `rgb(var(${cssVariableName(token)}) / <alpha-value>)`]),
);

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    extend: {
      colors: themedColors,
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      maxWidth: {
        page: '80rem',
        prose: '65ch',
      },
      aspectRatio: {
        poster: '2 / 3',
      },
      gridTemplateColumns: {
        sidebar: '16rem minmax(0, 1fr)',
      },
    },
  },
  plugins: [themeVariablesPlugin],
};

export default config;

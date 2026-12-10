import type { Config } from 'tailwindcss';

/** Design tokens. Components use these names only, never raw hex or px values. */
export const colorTokens = {
  canvas: '#141414',
  surface: '#1f1f1f',
  ink: '#ffffff',
  muted: '#b3b3b3',
  accent: '#e50914',
  'accent-strong': '#b20710',
  placeholder: '#2f2f2f',
  'placeholder-ink': '#e5e5e5',
} as const;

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
      colors: colorTokens,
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
  plugins: [],
};

export default config;

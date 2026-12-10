import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { DARK_SCHEME_QUERY, DARK_THEME_CLASS, THEME_PREFERENCES, THEME_STORAGE_KEY } from './theme';

// Vitest runs from apps/web (workspace root of this package).
const INDEX_HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/.exec(INDEX_HTML)?.[1] ?? '';

function runPrePaintScript(): void {
  // Runs the real inline script so its behaviour, not just its text, is checked.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- source is our own index.html
  const prePaintScript = new Function(INLINE_SCRIPT) as () => void;
  prePaintScript();
}

function stubDevice(prefersDark: boolean) {
  vi.stubGlobal('matchMedia', (media: string) => ({
    matches: media === DARK_SCHEME_QUERY && prefersDark,
  }));
}

const isRootDark = () => document.documentElement.classList.contains(DARK_THEME_CLASS);

describe('index.html pre-paint theme script', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove(DARK_THEME_CLASS);
  });

  it('uses the same storage key, values, query and class as the app', () => {
    expect(INLINE_SCRIPT).toContain(`'${THEME_STORAGE_KEY}'`);
    expect(INLINE_SCRIPT).toContain(`'${DARK_SCHEME_QUERY}'`);
    expect(INLINE_SCRIPT).toContain(`classList.add('${DARK_THEME_CLASS}')`);
    for (const preference of THEME_PREFERENCES) {
      expect(INLINE_SCRIPT).toContain(`'${preference}'`);
    }
  });

  it.each([
    ['dark', false, true],
    ['light', true, false],
    ['system', true, true],
    ['system', false, false],
    ['sepia', true, true],
    [null, false, false],
  ] as const)('stored %j with prefersDark=%s gives dark=%s', (stored, prefersDark, isDark) => {
    if (stored !== null) window.localStorage.setItem(THEME_STORAGE_KEY, stored);
    stubDevice(prefersDark);

    runPrePaintScript();

    expect(isRootDark()).toBe(isDark);
  });

  it('follows the device when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    stubDevice(true);

    runPrePaintScript();

    expect(isRootDark()).toBe(true);
  });
});

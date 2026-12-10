import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe on a rendered fragment. Colour contrast cannot be computed in jsdom,
 * so it is covered by the design-token contrast tests instead; the region rule
 * is skipped because components are tested outside the page landmarks.
 */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

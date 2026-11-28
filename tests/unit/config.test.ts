import { afterEach, describe, expect, it } from 'vitest';
import { now, toDateString, toLocalIso, toTimeString } from '../../src/server/config.ts';

afterEach(() => {
  delete process.env.APP_NOW;
});

describe('config', () => {
  it('AC-RATTAL-03: APP_NOW overrides now', () => {
    process.env.APP_NOW = '2026-12-01T10:40';
    const d = now();
    expect(toDateString(d)).toBe('2026-12-01');
    expect(toTimeString(d)).toBe('10:40');
    expect(toLocalIso(d)).toBe('2026-12-01T10:40:00');

    delete process.env.APP_NOW;
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(5000);
  });

  it('AC-RATTAL-07: invalid APP_NOW throws', () => {
    for (const bad of ['not-a-date', '2026-13-40T10:00', '2026-12-01']) {
      process.env.APP_NOW = bad;
      expect(() => now()).toThrow(/APP_NOW/);
    }
  });
});

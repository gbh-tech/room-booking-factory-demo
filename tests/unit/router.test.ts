import { describe, expect, it } from 'vitest';
import { parseHash, resolvePath } from '../../src/web/router.ts';

describe('router', () => {
  it('AC-NWTSH-05: parses path and query params', () => {
    const { path, params } = parseHash('#/book?room=1&date=2026-12-01&start=10:00');
    expect(path).toBe('/book');
    expect(resolvePath(path)).toBe('/book');
    expect(params.get('room')).toBe('1');
    expect(params.get('date')).toBe('2026-12-01');
    expect(params.get('start')).toBe('10:00');
  });

  it('AC-NWTSH-07: unknown path resolves to rooms', () => {
    expect(resolvePath(parseHash('#/nowhere').path)).toBe('/rooms');
    expect(resolvePath(parseHash('').path)).toBe('/rooms');
    expect(resolvePath(parseHash('#/').path)).toBe('/rooms');
    expect(resolvePath(parseHash('#/schedule').path)).toBe('/schedule');
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/web/styles/tokens.css', 'utf8');

function colours(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--color-[a-z-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const light = colours(/:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '');
const dark = colours(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '');

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS: [string, string][] = [];
for (const fg of ['text', 'text-secondary', 'text-muted']) {
  for (const bg of ['bg', 'surface', 'subtle']) PAIRS.push([fg, bg]);
}
PAIRS.push(
  ['primary', 'surface'],
  ['on-primary', 'primary'],
  ['primary-strong', 'primary-soft'],
  ['primary-strong', 'primary-tint'],
  ['danger', 'surface'],
  ['danger-strong', 'danger-soft'],
  ['success-text', 'success-soft'],
  ['warning-text', 'warning-soft'],
);

describe('dark theme tokens', () => {
  it('AC-FTDCS-05 dark block overrides every colour token', () => {
    expect(Object.keys(light).length).toBe(23);
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
    for (const value of Object.values(dark)) expect(value).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it.each(PAIRS)('AC-FTDCS-05 dark text pairs reach 4.5:1: %s on %s', (fg, bg) => {
    expect(ratio(dark[`--color-${fg}`], dark[`--color-${bg}`])).toBeGreaterThanOrEqual(4.5);
  });
});

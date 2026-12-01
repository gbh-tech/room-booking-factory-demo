import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/web/styles/tokens.css', import.meta.url), 'utf8');

function colours(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}

const rootBlock = /^:root\s*\{([^}]*)\}/m.exec(css)?.[1] ?? '';
const darkBlock = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const light = colours(rootBlock);
const dark = colours(darkBlock);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const pairs: [string, string][] = [
  ['--color-text', '--color-bg'],
  ['--color-text', '--color-surface'],
  ['--color-text-secondary', '--color-bg'],
  ['--color-text-secondary', '--color-surface'],
  ['--color-text-muted', '--color-bg'],
  ['--color-text-muted', '--color-surface'],
  ['--color-text-muted', '--color-subtle'],
  ['--color-primary', '--color-surface'],
  ['--color-primary', '--color-primary-soft'],
  ['--color-on-primary', '--color-primary'],
  ['--color-primary-strong', '--color-primary-soft'],
  ['--color-primary-strong', '--color-primary-tint'],
  ['--color-danger-strong', '--color-surface'],
  ['--color-danger-strong', '--color-danger-soft'],
  ['--color-success-text', '--color-success-soft'],
  ['--color-warning-text', '--color-warning-soft'],
  ['--color-text', '--color-primary-soft'],
];

const lightExpected: Record<string, string> = {
  '--color-bg': '#f7f7f8', '--color-surface': '#ffffff', '--color-text': '#18181b',
  '--color-text-secondary': '#3f3f46', '--color-text-muted': '#52525b', '--color-border': '#e4e4e7',
  '--color-border-strong': '#d4d4d8', '--color-subtle': '#f4f4f5', '--color-primary': '#1d4ed8',
  '--color-primary-strong': '#1e3a8a', '--color-primary-soft': '#eff6ff', '--color-primary-tint': '#dbeafe',
  '--color-primary-border': '#93c5fd', '--color-primary-ring': '#bfdbfe', '--color-on-primary': '#ffffff',
  '--color-danger': '#dc2626', '--color-danger-strong': '#b91c1c', '--color-danger-soft': '#fef2f2',
  '--color-danger-border': '#fecaca', '--color-success-soft': '#d1fae5', '--color-success-text': '#065f46',
  '--color-warning-soft': '#fef3c7', '--color-warning-text': '#92400e',
};

describe('dark palette', () => {
  it('AC-DCP-01 dark block overrides every colour token', () => {
    expect(Object.keys(light)).toHaveLength(23);
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it.each(pairs)('AC-DCP-02 dark %s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(dark[fg]!, dark[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it('AC-DCP-03 light colour tokens are unchanged', () => {
    expect(light).toEqual(lightExpected);
  });

  it('AC-DCP-04 root declares color-scheme light dark', () => {
    expect(/^\s*color-scheme:\s*light dark;/m.exec(rootBlock)).not.toBeNull();
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../e2e/helpers/theme.ts';

const css = readFileSync('src/web/styles/tokens.css', 'utf8');

function colours(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) out[m[1]] = m[2];
  return out;
}

const lightBlock = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const darkBlock = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const light = colours(lightBlock);
const dark = colours(darkBlock);

const palette: Record<string, string> = {
  '--color-bg': '#0f0f11',
  '--color-surface': '#18181b',
  '--color-text': '#f4f4f5',
  '--color-text-secondary': '#d4d4d8',
  '--color-text-muted': '#a1a1aa',
  '--color-border': '#27272a',
  '--color-border-strong': '#3f3f46',
  '--color-subtle': '#1f1f23',
  '--color-primary': '#60a5fa',
  '--color-primary-strong': '#93c5fd',
  '--color-primary-soft': '#172554',
  '--color-primary-tint': '#1e3a8a',
  '--color-primary-border': '#3b82f6',
  '--color-primary-ring': '#1e40af',
  '--color-on-primary': '#0b1220',
  '--color-danger': '#f87171',
  '--color-danger-strong': '#fca5a5',
  '--color-danger-soft': '#2a1215',
  '--color-danger-border': '#7f1d1d',
  '--color-success-soft': '#052e1f',
  '--color-success-text': '#6ee7b7',
  '--color-warning-soft': '#2b1d05',
  '--color-warning-text': '#fcd34d',
};

function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

const pairs: [string, string][] = [
  ...['text', 'text-secondary', 'text-muted'].flatMap((fg): [string, string][] =>
    ['bg', 'surface', 'subtle'].map((bg): [string, string] => [fg, bg]),
  ),
  ['primary', 'surface'],
  ['on-primary', 'primary'],
  ['primary-strong', 'primary-soft'],
  ['primary-strong', 'primary-tint'],
  ['danger', 'surface'],
  ['danger-strong', 'danger-soft'],
  ['success-text', 'success-soft'],
  ['warning-text', 'warning-soft'],
];

describe('dark palette', () => {
  it('AC-DCP-01 every light colour token has a dark value', () => {
    expect(Object.keys(light).length).toBe(23);
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it('AC-DCP-02 dark values match the palette', () => {
    expect(dark).toEqual(palette);
  });

  it.each(pairs)('AC-DCP-03 dark text pair %s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(rgb(dark[`--color-${fg}`]), rgb(dark[`--color-${bg}`]))).toBeGreaterThanOrEqual(4.5);
  });

  it('AC-DCP-04 root follows the device colour scheme', () => {
    expect(lightBlock).toContain('color-scheme: light dark');
  });
});

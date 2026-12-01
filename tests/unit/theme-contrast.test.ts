import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../e2e/helpers/theme';

const css = readFileSync(new URL('../../src/web/styles/tokens.css', import.meta.url), 'utf8');

function colourTokens(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}

const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const lightRoot = /:root\s*{([^}]*)}/.exec(css.slice(0, darkStart))?.[1] ?? '';
const darkRoot = /:root\s*{([^}]*)}/.exec(css.slice(darkStart))?.[1] ?? '';
const light = colourTokens(lightRoot);
const dark = colourTokens(darkRoot);

const expectedDark: Record<string, string> = {
  bg: '#0f0f11',
  surface: '#18181b',
  text: '#f4f4f5',
  'text-secondary': '#d4d4d8',
  'text-muted': '#a1a1aa',
  border: '#27272a',
  'border-strong': '#3f3f46',
  subtle: '#1f1f23',
  primary: '#60a5fa',
  'primary-strong': '#93c5fd',
  'primary-soft': '#172554',
  'primary-tint': '#1e3a8a',
  'primary-border': '#3b82f6',
  'primary-ring': '#1e40af',
  'on-primary': '#0b1220',
  danger: '#f87171',
  'danger-strong': '#fca5a5',
  'danger-soft': '#2a1215',
  'danger-border': '#7f1d1d',
  'success-soft': '#052e1f',
  'success-text': '#6ee7b7',
  'warning-soft': '#2b1d05',
  'warning-text': '#fcd34d',
};

const expectedLight: Record<string, string> = {
  bg: '#f7f7f8',
  surface: '#ffffff',
  text: '#18181b',
  'text-secondary': '#3f3f46',
  'text-muted': '#52525b',
  border: '#e4e4e7',
  'border-strong': '#d4d4d8',
  subtle: '#f4f4f5',
  primary: '#1d4ed8',
  'primary-strong': '#1e3a8a',
  'primary-soft': '#eff6ff',
  'primary-tint': '#dbeafe',
  'primary-border': '#93c5fd',
  'primary-ring': '#bfdbfe',
  'on-primary': '#ffffff',
  danger: '#dc2626',
  'danger-strong': '#b91c1c',
  'danger-soft': '#fef2f2',
  'danger-border': '#fecaca',
  'success-soft': '#d1fae5',
  'success-text': '#065f46',
  'warning-soft': '#fef3c7',
  'warning-text': '#92400e',
};

function rgb(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

const pairs: [string, string][] = [
  ...(['text', 'text-secondary', 'text-muted'] as const).flatMap((fg) =>
    (['bg', 'surface', 'subtle'] as const).map((bg): [string, string] => [fg, bg]),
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
    expect(lightRoot).toMatch(/color-scheme:\s*light dark\s*;/);
    expect(Object.keys(light)).toHaveLength(23);
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it('AC-DCP-02 dark values match the specified palette', () => {
    expect(dark).toEqual(expectedDark);
  });

  it('AC-DCP-03 17 dark pairs reach 4.5:1', () => {
    expect(pairs).toHaveLength(17);
    for (const [fg, bg] of pairs) {
      expect(contrast(rgb(dark[fg]), rgb(dark[bg])), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('AC-DCP-04 light values are unchanged', () => {
    expect(light).toEqual(expectedLight);
  });
});

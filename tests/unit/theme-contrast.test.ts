import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../e2e/helpers/theme.ts';

const css = readFileSync(new URL('../../src/web/styles/tokens.css', import.meta.url), 'utf8');

function declarations(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}

const rootBlock = /^:root\s*\{([^}]*)\}/m.exec(css)?.[1] ?? '';
const darkBlock = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const light = declarations(rootBlock);
const dark = declarations(darkBlock);

const rgb = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

const expectedDark = {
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

const expectedLight = {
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

describe('theme palette', () => {
  it('AC-DCP-01 every light colour token has the specified dark value', () => {
    for (const name of Object.keys(light)) expect(dark, name).toHaveProperty(name);
    expect(dark).toEqual(expectedDark);
  });

  it('AC-DCP-03 light colour values are unchanged', () => {
    expect(light).toEqual(expectedLight);
  });

  it('AC-DCP-04 root declares color-scheme light dark', () => {
    expect(rootBlock).toMatch(/color-scheme:\s*light dark\s*;/);
  });

  describe('AC-DCP-02 17 dark text pairs reach 4.5:1', () => {
    it('lists 17 pairs', () => {
      expect(pairs).toHaveLength(17);
    });
    it.each(pairs)('%s on %s', (fg, bg) => {
      expect(contrast(rgb(dark[fg]), rgb(dark[bg]))).toBeGreaterThanOrEqual(4.5);
    });
  });
});

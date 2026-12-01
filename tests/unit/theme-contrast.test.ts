import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../e2e/helpers/theme';

const css = readFileSync('src/web/styles/tokens.css', 'utf8');

function parse(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}

const lightBlock = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));
const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const darkBlock = css.slice(darkStart);
const light = parse(lightBlock);
const dark = parse(darkBlock);

function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

const LIGHT_EXPECTED: Record<string, string> = {
  '--color-bg': '#f7f7f8',
  '--color-surface': '#ffffff',
  '--color-text': '#18181b',
  '--color-text-secondary': '#3f3f46',
  '--color-text-muted': '#52525b',
  '--color-border': '#e4e4e7',
  '--color-border-strong': '#d4d4d8',
  '--color-subtle': '#f4f4f5',
  '--color-primary': '#1d4ed8',
  '--color-primary-strong': '#1e3a8a',
  '--color-primary-soft': '#eff6ff',
  '--color-primary-tint': '#dbeafe',
  '--color-primary-border': '#93c5fd',
  '--color-primary-ring': '#bfdbfe',
  '--color-on-primary': '#ffffff',
  '--color-danger': '#dc2626',
  '--color-danger-strong': '#b91c1c',
  '--color-danger-soft': '#fef2f2',
  '--color-danger-border': '#fecaca',
  '--color-success-soft': '#d1fae5',
  '--color-success-text': '#065f46',
  '--color-warning-soft': '#fef3c7',
  '--color-warning-text': '#92400e',
};

const PAIRS: [string, string][] = [
  ...['text', 'text-secondary', 'text-muted'].flatMap((t): [string, string][] =>
    ['bg', 'surface', 'subtle'].map((b) => [t, b] as [string, string]),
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

describe('theme tokens', () => {
  it('AC-DCP-01 every light token has a dark value', () => {
    expect(Object.keys(light)).toHaveLength(23);
    for (const name of Object.keys(light)) expect(dark[name], name).toBeDefined();
    expect(Object.keys(dark)).toHaveLength(23);
  });

  it.each(PAIRS)('AC-DCP-02 dark text pairs reach 4.5:1: %s on %s', (fg, bg) => {
    expect(contrast(rgb(dark[`--color-${fg}`]), rgb(dark[`--color-${bg}`]))).toBeGreaterThanOrEqual(4.5);
  });

  it('AC-DCP-03 root declares color-scheme light dark', () => {
    expect(lightBlock).toContain('color-scheme: light dark');
  });

  it('AC-DCP-04 light values unchanged', () => {
    expect(light).toEqual(LIGHT_EXPECTED);
  });
});

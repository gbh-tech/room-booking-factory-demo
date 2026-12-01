import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../e2e/helpers/theme.ts';

const css = readFileSync('src/web/styles/tokens.css', 'utf8');

const parse = (block: string): Record<string, string> =>
  Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2].toLowerCase()]));

const lightBlock = /^:root\s*\{([^}]*)\}/m.exec(css)?.[1] ?? '';
const darkBlock = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const light = parse(lightBlock);
const dark = parse(darkBlock);

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

const expectedDark = {
  bg: '#0f0f11', surface: '#18181b', text: '#f4f4f5', 'text-secondary': '#d4d4d8', 'text-muted': '#a1a1aa',
  border: '#27272a', 'border-strong': '#3f3f46', subtle: '#1f1f23', primary: '#60a5fa', 'primary-strong': '#93c5fd',
  'primary-soft': '#172554', 'primary-tint': '#1e3a8a', 'primary-border': '#3b82f6', 'primary-ring': '#1e40af',
  'on-primary': '#0b1220', danger: '#f87171', 'danger-strong': '#fca5a5', 'danger-soft': '#2a1215',
  'danger-border': '#7f1d1d', 'success-soft': '#052e1f', 'success-text': '#6ee7b7', 'warning-soft': '#2b1d05',
  'warning-text': '#fcd34d',
};

const expectedLight = {
  bg: '#f7f7f8', surface: '#ffffff', text: '#18181b', 'text-secondary': '#3f3f46', 'text-muted': '#52525b',
  border: '#e4e4e7', 'border-strong': '#d4d4d8', subtle: '#f4f4f5', primary: '#1d4ed8', 'primary-strong': '#1e3a8a',
  'primary-soft': '#eff6ff', 'primary-tint': '#dbeafe', 'primary-border': '#93c5fd', 'primary-ring': '#bfdbfe',
  'on-primary': '#ffffff', danger: '#dc2626', 'danger-strong': '#b91c1c', 'danger-soft': '#fef2f2',
  'danger-border': '#fecaca', 'success-soft': '#d1fae5', 'success-text': '#065f46', 'warning-soft': '#fef3c7',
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

describe('theme tokens', () => {
  it('AC-DCP-01 dark block sets the 23 dark values', () => {
    expect(Object.keys(dark)).toHaveLength(23);
    expect(dark).toEqual(expectedDark);
  });

  it('AC-DCP-02 light values are unchanged', () => {
    expect(light).toEqual(expectedLight);
  });

  it('AC-DCP-03 every light colour token has a dark value', () => {
    for (const name of Object.keys(light)) expect(dark, name).toHaveProperty(name);
  });

  it.each(pairs)('AC-DCP-04 the 17 text pairs reach 4.5:1: %s on %s', (fg, bg) => {
    expect(contrast(rgb(dark[fg]), rgb(dark[bg]))).toBeGreaterThanOrEqual(4.5);
  });
});

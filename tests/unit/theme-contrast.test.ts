import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/web/styles/tokens.css', 'utf8');

function body(selector: string, from = 0): string {
  const start = css.indexOf(`${selector} {`, from);
  if (start < 0) throw new Error(`missing block ${selector}`);
  const open = css.indexOf('{', start);
  return css.slice(open + 1, css.indexOf('}', open));
}

function colors(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}

const light = colors(body(':root'));
const mediaStart = css.indexOf('@media (prefers-color-scheme: dark)');
const dark = colors(body(":root:not([data-theme='light'])", mediaStart));
const darkAttr = colors(body(":root[data-theme='dark']", css.indexOf('}', css.indexOf(":root:not([data-theme='light']) {"))));

const expectedDark: Record<string, string> = {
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

const expectedLight: Record<string, string> = {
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

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const pairs: [string, string][] = [
  ...['text', 'text-secondary', 'text-muted'].flatMap((t): [string, string][] =>
    ['bg', 'surface', 'subtle'].map((b): [string, string] => [t, b]),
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

describe('dark colour palette', () => {
  it('AC-DCP-01 every light colour token has a dark value', () => {
    for (const name of Object.keys(light)) {
      expect(dark[name], name).toBeDefined();
      expect(darkAttr[name], name).toBeDefined();
    }
  });

  it('AC-DCP-02 media and data-theme dark blocks set the same 23 values', () => {
    expect(Object.keys(dark)).toHaveLength(23);
    expect(dark).toEqual(expectedDark);
    expect(darkAttr).toEqual(expectedDark);
  });

  it('AC-DCP-03 17 text pairs reach 4.5:1', () => {
    expect(pairs).toHaveLength(17);
    for (const [fg, bg] of pairs) {
      expect(contrast(dark[`--color-${fg}`], dark[`--color-${bg}`]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('AC-DCP-04 light palette is unchanged', () => {
    expect(light).toEqual(expectedLight);
  });

  it('AC-DCP-05 color-scheme follows the theme', () => {
    expect(body(':root')).toMatch(/color-scheme:\s*light dark;/);
    expect(body(":root[data-theme='light']")).toMatch(/color-scheme:\s*light;/);
    expect(body(":root[data-theme='dark']")).toMatch(/color-scheme:\s*dark;/);
  });
});

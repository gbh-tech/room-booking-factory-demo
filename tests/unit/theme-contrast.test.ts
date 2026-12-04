import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../e2e/helpers/theme.ts';

const css = readFileSync(new URL('../../src/web/styles/tokens.css', import.meta.url), 'utf8');

const DARK = {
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

const LIGHT = {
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

/** Body of the first block whose selector line starts with `selector` (no nested braces). */
function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return '';
  const open = css.indexOf('{', start);
  return css.slice(open + 1, css.indexOf('}', open));
}

function colours(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{3,8});/g)) out[m[1]] = m[2];
  return out;
}

const mediaDark = colours(block(":root:not([data-theme='light'])"));
const savedDark = colours(
  [...css.matchAll(/:root\[data-theme='dark'\] \{([^}]*)\}/g)].map((m) => m[1]).join('\n'),
);
const light = colours(block(':root'));

function rgb(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

describe('theme tokens', () => {
  it('AC-KDCR-01 every light colour token has the listed dark value', () => {
    expect(Object.keys(DARK)).toHaveLength(23);
    for (const name of Object.keys(light)) expect(mediaDark[name], name).toBeDefined();
    expect(mediaDark).toEqual(DARK);
  });

  it('AC-KDCR-02 device-dark and saved-dark blocks set the same 23 values', () => {
    expect(Object.keys(savedDark)).toHaveLength(23);
    expect(savedDark).toEqual(mediaDark);
    const media = css.indexOf('@media (prefers-color-scheme: dark)');
    expect(media).toBeGreaterThan(-1);
    expect(css.indexOf(":root[data-theme='dark'] {\n  --color")).toBeGreaterThan(media);
  });

  it('AC-KDCR-03 17 dark text pairs reach 4.5:1', () => {
    const d = DARK as Record<string, string>;
    const pairs: [string, string][] = [];
    for (const fg of ['text', 'text-secondary', 'text-muted'])
      for (const bg of ['bg', 'surface', 'subtle']) pairs.push([fg, bg]);
    pairs.push(
      ['primary', 'surface'],
      ['on-primary', 'primary'],
      ['primary-strong', 'primary-soft'],
      ['primary-strong', 'primary-tint'],
      ['danger', 'surface'],
      ['danger-strong', 'danger-soft'],
      ['success-text', 'success-soft'],
      ['warning-text', 'warning-soft'],
    );
    expect(pairs).toHaveLength(17);
    for (const [fg, bg] of pairs) {
      const ratio = contrast(rgb(mediaDark[fg] ?? d[fg]), rgb(mediaDark[bg] ?? d[bg]));
      expect(ratio, `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('AC-KDCR-04 light values are unchanged', () => {
    expect(light).toEqual(LIGHT);
  });

  it('AC-KDCR-05 color-scheme follows the theme', () => {
    expect(block(':root')).toContain('color-scheme: light dark;');
    expect(block(":root[data-theme='light']")).toContain('color-scheme: light;');
    const darkBlocks = [...css.matchAll(/:root\[data-theme='dark'\] \{([^}]*)\}/g)].map((m) => m[1]);
    expect(darkBlocks.some((b) => b.includes('color-scheme: dark;'))).toBe(true);
  });
});

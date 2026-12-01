import type { Locator } from '@playwright/test';

export async function colours(locator: Locator): Promise<{ color: string; background: string }> {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return { color: s.color, background: s.backgroundColor };
  });
}

function luminance(rgb: string): number {
  const m = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)(?:[\s,/]+(\d+(?:\.\d+)?%?))?\s*\)$/.exec(
    rgb.trim(),
  );
  if (!m) throw new Error(`Cannot parse colour: ${rgb}`);
  if (m[4] !== undefined) {
    const alpha = m[4].endsWith('%') ? Number.parseFloat(m[4]) / 100 : Number.parseFloat(m[4]);
    if (alpha === 0) throw new Error(`Transparent colour (alpha 0): ${rgb}`);
  }
  const [r, g, b] = [m[1], m[2], m[3]].map((v) => {
    const c = Number.parseFloat(v) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(rgbA: string, rgbB: string): number {
  const a = luminance(rgbA);
  const b = luminance(rgbB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

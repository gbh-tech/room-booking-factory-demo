import type { Locator } from '@playwright/test';

export async function colours(locator: Locator): Promise<{ color: string; background: string }> {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return { color: s.color, background: s.backgroundColor };
  });
}

function parseRgb(value: string): [number, number, number] {
  const m = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*(?:,\s*[\d.]+\s*)?\)$/.exec(
    value.trim(),
  );
  if (!m) throw new Error(`Unsupported colour format: "${value}" (expected rgb(r, g, b) or rgba(r, g, b, a))`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function luminance(rgb: string): number {
  const [r, g, b] = parseRgb(rgb).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(rgbA: string, rgbB: string): number {
  const a = luminance(rgbA);
  const b = luminance(rgbB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

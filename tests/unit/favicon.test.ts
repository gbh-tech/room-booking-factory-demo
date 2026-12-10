import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const svg = readFileSync('src/web/assets/favicon.svg', 'utf8');
const layout = readFileSync('src/web/layout.ts', 'utf8');

describe('favicon', () => {
  it('AC-STGTI-03 icon uses the header crop of the unchanged GBH artwork', () => {
    const iconBox = svg.match(/<svg[^>]*\sviewBox="([^"]+)"/)![1];
    const headerBox = layout.match(/class="brand-logo"[^>]*viewBox="([^"]+)"/)![1];
    expect(iconBox).toBe(headerBox);
    expect(iconBox).toBe('385 230 1225 835');

    const image = svg.match(/<image\s[^>]*>/)![0];
    expect(image).toMatch(/\swidth="1920"/);
    expect(image).toMatch(/\sheight="1200"/);

    const prefix = 'data:image/png;base64,';
    const href = image.match(/href="([^"]+)"/)![1];
    expect(href.startsWith(prefix)).toBe(true);
    const decoded = Buffer.from(href.slice(prefix.length), 'base64');
    expect(decoded.equals(readFileSync('src/web/assets/gbh-logo.png'))).toBe(true);
  });
});

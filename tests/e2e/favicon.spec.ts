import { expect, test } from '@playwright/test';

const PAGES = [
  '#/rooms',
  '#/schedule',
  '#/book?room=1&date=2026-12-01&start=10:00',
  '#/my-bookings',
];

test.use({ viewport: { width: 1440, height: 800 } });

async function iconHref(page: import('@playwright/test').Page) {
  const icons = page.locator('link[rel="icon"]');
  await expect(icons).toHaveCount(1);
  return (await icons.getAttribute('href'))!;
}

test('AC-STGTI-01 icon link resolves to an image on every route', async ({ page }) => {
  for (const hash of PAGES) {
    await page.goto(`/${hash}`);
    const href = await iconHref(page);
    const result = await page.evaluate(async (url) => {
      const r = await fetch(url);
      return { status: r.status, type: r.headers.get('content-type') };
    }, href);
    expect(result.status).toBe(200);
    expect(result.type?.startsWith('image/')).toBe(true);
  }
});

test('AC-STGTI-02 icon is the fingerprinted build asset', async ({ page }) => {
  for (const hash of PAGES) {
    await page.goto(`/${hash}`);
    expect(await iconHref(page)).toMatch(/^\/assets\/favicon-[\w-]+\.svg$/);
  }
});

test('AC-STGTI-04 icon decodes as a non-empty image', async ({ page }) => {
  for (const hash of PAGES) {
    await page.goto(`/${hash}`);
    const href = await iconHref(page);
    const width = await page.evaluate(
      (url) =>
        new Promise<number>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img.naturalWidth);
          img.onerror = () => reject(new Error('icon failed to load'));
          img.src = url;
        }),
      href,
    );
    expect(width).toBeGreaterThan(0);
  }
});

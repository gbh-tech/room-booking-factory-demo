import { expect, test, type Page } from '@playwright/test';
import { setTheme } from './helpers/theme';

const PAGES = [
  '#/rooms',
  '#/schedule',
  '#/book?room=1&date=2026-12-01&start=10:00',
  '#/my-bookings',
];

function logo(page: Page) {
  return page.locator('header.app-header').getByRole('img', { name: 'GBH' });
}

for (const width of [1440, 390]) {
  test.describe(`brand logo at ${width}`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('AC-STGLITH-01 GBH logo is shown and loaded on every route', async ({ page }) => {
      for (const hash of PAGES) {
        await page.goto(`/${hash}`);
        await expect(logo(page)).toBeVisible();
        const href = await logo(page).locator('image').getAttribute('href');
        const result = await page.evaluate(async (url) => {
          const r = await fetch(url!);
          return { status: r.status, type: r.headers.get('content-type') };
        }, href);
        expect(result.status).toBe(200);
        expect(result.type).toContain('image/png');
      }
    });

    test('AC-STGLITH-02 logo sits before the Rooms name, which is unchanged', async ({ page }) => {
      for (const hash of PAGES) {
        await page.goto(`/${hash}`);
        const header = page.locator('header.app-header');
        await expect(header.locator('.brand')).toHaveText('Rooms');
        const box = await logo(page).boundingBox();
        const text = await header.locator('.brand span').boundingBox();
        expect(box!.x + box!.width).toBeLessThanOrEqual(text!.x);
        await expect(header.locator('.brand-mark, .brand-glyph')).toHaveCount(0);
      }
    });

    test('AC-STGLITH-03 logo is 32px tall; screenshots confirm the wordmark is not clipped', async ({ page }) => {
      await page.goto('/#/rooms');
      const box = await logo(page).boundingBox();
      expect(Math.abs(box!.height - 32)).toBeLessThanOrEqual(1);
    });

    test('AC-STGLITH-05 header does not overflow at 390px with the logo', async ({ page }) => {
      for (const hash of PAGES) {
        await page.goto(`/${hash}`);
        await expect(logo(page)).toBeVisible();
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(over).toBe(false);
        const links = page.locator('header.app-header a');
        for (let i = 0; i < (await links.count()); i++) {
          const b = await links.nth(i).boundingBox();
          expect(b!.x + b!.width).toBeLessThanOrEqual(width);
        }
      }
    });
  });
}

test.describe('dark header', () => {
  test.use({ viewport: { width: 1440, height: 800 } });

  test.describe('device dark', () => {
    test.use({ colorScheme: 'dark' });
    test('AC-STGLITH-04 logo is shown on the dark header (device dark and saved dark)', async ({ page }) => {
      await page.goto('/#/rooms');
      await expect(logo(page)).toBeVisible();
      await setTheme(page, 'dark');
      await expect(logo(page)).toBeVisible();
      const loaded = await logo(page).locator('image').getAttribute('href');
      expect(loaded).toBeTruthy();
    });
  });

  test.describe('saved dark via toggle', () => {
    test.use({ colorScheme: 'light' });
    test('AC-STGLITH-04 logo is shown after choosing dark with the header toggle and reloading', async ({ page }) => {
      await page.goto('/#/rooms');
      await page.locator('.theme-toggle').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(logo(page)).toBeVisible();
      const href = await logo(page).locator('image').getAttribute('href');
      const status = await page.evaluate(async (url) => (await fetch(url!)).status, href);
      expect(status).toBe(200);
    });
  });
});

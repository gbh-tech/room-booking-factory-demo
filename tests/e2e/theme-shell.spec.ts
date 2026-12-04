import { expect, test } from '@playwright/test';
import { colours } from './helpers/theme';

test.describe('Theme toggle and page frame', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const toggle = (page: import('@playwright/test').Page) => page.locator('.theme-toggle');
  const dataTheme = (page: import('@playwright/test').Page) =>
    page.evaluate(() => document.documentElement.getAttribute('data-theme'));

  test.describe('dark device', () => {
    test.use({ colorScheme: 'dark' });

    test.beforeEach(async ({ page }) => {
      await page.goto('/#/rooms');
      await expect(toggle(page)).toBeVisible();
    });

    test('AC-STTFTH-01 dark body and header colours', async ({ page }) => {
      expect(await colours(page.locator('body'))).toEqual({
        background: 'rgb(15, 15, 17)',
        color: 'rgb(244, 244, 245)',
      });
      expect((await colours(page.locator('.app-header'))).background).toBe('rgb(24, 24, 27)');
    });

    test('AC-STTFTH-02 dark active nav link and Book a room button', async ({ page }) => {
      expect(await colours(page.locator(".nav-link[aria-current='page']"))).toEqual({
        background: 'rgb(23, 37, 84)',
        color: 'rgb(96, 165, 250)',
      });
      expect(await colours(page.locator('.app-header .btn-primary'))).toEqual({
        background: 'rgb(96, 165, 250)',
        color: 'rgb(11, 18, 32)',
      });
    });

    test('AC-STTFTH-07 toggle switches a dark device to light', async ({ page }) => {
      await expect(toggle(page)).toHaveAccessibleName('Switch to light theme');
      await toggle(page).click();
      expect((await colours(page.locator('body'))).background).toBe('rgb(247, 247, 248)');
    });

    test('AC-STTFTH-10 toggle size and colours', async ({ page }) => {
      const box = await toggle(page).boundingBox();
      expect(box?.width).toBe(36);
      expect(box?.height).toBe(36);
      expect(await colours(toggle(page))).toEqual({
        background: 'rgb(24, 24, 27)',
        color: 'rgb(244, 244, 245)',
      });
      await expect(toggle(page)).toHaveCSS('border-top-width', '1px');
      await expect(toggle(page)).toHaveCSS('border-top-color', 'rgb(39, 39, 42)');
    });
  });

  test.describe('light device', () => {
    test.use({ colorScheme: 'light' });

    test('AC-STTFTH-03 light body unchanged', async ({ page }) => {
      await page.goto('/#/rooms');
      expect(await colours(page.locator('body'))).toEqual({
        background: 'rgb(247, 247, 248)',
        color: 'rgb(24, 24, 27)',
      });
    });

    test('AC-STTFTH-04 initial label follows the device', async ({ page }) => {
      await page.goto('/#/rooms');
      await expect(toggle(page)).toHaveAccessibleName('Switch to dark theme');
      expect(await dataTheme(page)).toBeNull();
    });

    test('AC-STTFTH-05 toggle switches to dark', async ({ page }) => {
      await page.goto('/#/rooms');
      await toggle(page).click();
      expect(await dataTheme(page)).toBe('dark');
      await expect(toggle(page)).toHaveAccessibleName('Switch to light theme');
      expect((await colours(page.locator('body'))).background).toBe('rgb(15, 15, 17)');
    });

    test('AC-STTFTH-06 saved choice survives reload', async ({ page }) => {
      await page.goto('/#/rooms');
      await toggle(page).click();
      await page.reload();
      expect(await dataTheme(page)).toBe('dark');
      await expect(toggle(page)).toHaveAccessibleName('Switch to light theme');
      expect((await colours(page.locator('body'))).background).toBe('rgb(15, 15, 17)');
    });

    test('AC-STTFTH-09 toggle works when storage fails', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('storage refused');
          },
        });
      });
      await page.goto('/#/rooms');
      await expect(toggle(page)).toHaveAccessibleName('Switch to dark theme');
      await toggle(page).click();
      expect(await dataTheme(page)).toBe('dark');
      await expect(toggle(page)).toHaveAccessibleName('Switch to light theme');
    });
  });

  test.describe('narrow window', () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test('AC-STTFTH-08 toggle fits at 360px', async ({ page }) => {
      await page.goto('/#/rooms');
      await expect(toggle(page)).toBeVisible();
      const widths = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(widths.scroll).toBeLessThanOrEqual(widths.inner);
      const box = await toggle(page).boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(360);
    });
  });
});

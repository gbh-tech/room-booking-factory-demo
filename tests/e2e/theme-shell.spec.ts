import { expect, test } from '@playwright/test';
import { colours } from './helpers/theme.ts';

test.use({ viewport: { width: 1440, height: 900 } });

const DARK_BG = 'rgb(15, 15, 17)';
const LIGHT_BG = 'rgb(247, 247, 248)';

test.describe('dark device, no saved choice', () => {
  test.use({ colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('header.app-header')).toBeVisible();
  });

  test('AC-HAPFID-01 body is dark', async ({ page }) => {
    expect(await colours(page.locator('body'))).toEqual({ color: 'rgb(244, 244, 245)', background: DARK_BG });
  });

  test('AC-HAPFID-02 header surface is dark', async ({ page }) => {
    expect((await colours(page.locator('header.app-header'))).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 active nav link in dark', async ({ page }) => {
    const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Rooms' });
    expect(await colours(link)).toEqual({ color: 'rgb(96, 165, 250)', background: 'rgb(23, 37, 84)' });
  });

  test('AC-HAPFID-04 Book a room button in dark', async ({ page }) => {
    const button = page.locator('header.app-header').getByRole('link', { name: 'Book a room' });
    expect(await colours(button)).toEqual({ color: 'rgb(11, 18, 32)', background: 'rgb(96, 165, 250)' });
  });

  test('AC-STFH-04 dark device, one click goes light', async ({ page }) => {
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    expect((await colours(page.locator('body'))).background).toBe(LIGHT_BG);
  });

  test('AC-STFH-08 toggle is a 36px bordered square', async ({ page }) => {
    const toggle = page.locator('.theme-toggle');
    const box = await toggle.boundingBox();
    expect(box?.width).toBe(36);
    expect(box?.height).toBe(36);
    const style = await toggle.evaluate((el) => {
      const s = getComputedStyle(el);
      return { border: s.borderTopWidth, borderColor: s.borderTopColor };
    });
    expect(style).toEqual({ border: '1px', borderColor: 'rgb(39, 39, 42)' });
    expect(await colours(toggle)).toEqual({ color: 'rgb(244, 244, 245)', background: 'rgb(24, 24, 27)' });
  });
});

test.describe('light device', () => {
  test.use({ colorScheme: 'light' });

  test('AC-HAPFID-05 light body unchanged', async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('header.app-header')).toBeVisible();
    expect(await colours(page.locator('body'))).toEqual({ color: 'rgb(24, 24, 27)', background: LIGHT_BG });
  });

  test('AC-STFH-01 light device, no saved choice', async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBeNull();
  });

  test('AC-STFH-02 click switches to dark and back', async ({ page }) => {
    await page.goto('/#/rooms');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
    expect((await colours(page.locator('body'))).background).toBe(DARK_BG);
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  });

  test('AC-STFH-03 choice survives reload', async ({ page }) => {
    await page.goto('/#/rooms');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
    expect((await colours(page.locator('body'))).background).toBe(DARK_BG);
  });

  test('AC-STFH-06 icon follows the theme', async ({ page }) => {
    await page.goto('/#/rooms');
    const icon = page.locator('.theme-toggle svg');
    await expect(icon).toHaveAttribute('data-icon', 'moon');
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    await page.locator('.theme-toggle').click();
    await expect(icon).toHaveAttribute('data-icon', 'sun');
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
  });

  test('AC-STFH-07 toggle works when storage throws', async ({ page }) => {
    await page.addInitScript(() => {
      const fail = () => {
        throw new Error('storage disabled');
      };
      Object.defineProperty(window, 'localStorage', {
        get: fail,
        configurable: true,
      });
    });
    await page.goto('/#/rooms');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    expect((await colours(page.locator('body'))).background).toBe(DARK_BG);
  });

  test('AC-STFH-09 saved choice applies before the app script', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
    await page.route('**/*.ts', (route) => route.abort());
    await page.route('**/assets/*.js', (route) => route.abort());
    await page.goto('/#/rooms');
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
  });
});

test.describe('narrow window', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-STFH-05 no overflow at 360x740', async ({ page }) => {
    await page.goto('/#/rooms');
    const toggle = page.locator('.theme-toggle');
    await expect(toggle).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const box = await toggle.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(360);
  });
});

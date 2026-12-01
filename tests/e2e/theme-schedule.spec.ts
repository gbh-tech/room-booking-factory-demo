import { expect, test, type Page } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
// Read-only: this spec never creates or cancels bookings.
const URL = '/#/schedule?date=2026-12-01';

const standup = (page: Page) =>
  page.locator('.schedule-block:not(.schedule-block-mine)').filter({ hasText: 'Standup' }).first();
const mine = (page: Page) => page.locator('.schedule-block-mine').first();

test.describe('schedule in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test('AC-SSID-01 schedule box in dark', async ({ page }) => {
    await page.goto(URL);
    const box = page.locator('.schedule-box').first();
    await expect(box).toBeVisible();
    expect((await colours(box)).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-SSID-02 booked block in dark', async ({ page }) => {
    await page.goto(URL);
    await expect(standup(page)).toBeVisible();
    expect(await colours(standup(page))).toEqual({ color: 'rgb(147, 197, 253)', background: 'rgb(30, 58, 138)' });
  });

  test('AC-SSID-03 own block in dark', async ({ page }) => {
    await page.goto(URL);
    await expect(mine(page)).toBeVisible();
    expect(await colours(mine(page))).toEqual({ color: 'rgb(11, 18, 32)', background: 'rgb(96, 165, 250)' });
  });

  test('AC-SSID-04 now-line in dark', async ({ page }) => {
    await page.goto(URL);
    const now = page.locator('.schedule-now').first();
    await expect(now).toBeAttached();
    expect((await colours(now)).background).toBe('rgb(248, 113, 113)');
  });

  test('AC-SSID-05 hour labels in dark', async ({ page }) => {
    await page.goto(URL);
    const hour = page.locator('.schedule-hour').first();
    await expect(hour).toBeVisible();
    expect((await colours(hour)).color).toBe('rgb(161, 161, 170)');
  });

  test('AC-SSID-06 text pairs reach 4.5:1', async ({ page }) => {
    await page.goto(URL);
    await expect(standup(page)).toBeVisible();
    const booked = await colours(standup(page));
    const own = await colours(mine(page));
    const hour = await colours(page.locator('.schedule-hour').first());
    const box = await colours(page.locator('.schedule-box').first());
    expect(contrast(booked.color, booked.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(own.color, own.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hour.color, box.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('schedule with a saved dark choice', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-SSID-07 saved dark wins over light device', async ({ page }) => {
    await page.goto(URL);
    await setTheme(page, 'dark');
    const box = page.locator('.schedule-box').first();
    await expect(box).toBeVisible();
    expect((await colours(box)).background).toBe('rgb(24, 24, 27)');
  });
});

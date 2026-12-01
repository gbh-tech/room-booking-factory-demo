import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

const box = (page: Page) => page.locator('.schedule-box');
const other = (page: Page) =>
  page
    .locator('.schedule-row[data-room-id="1"] .schedule-block:not(.schedule-block-mine)')
    .filter({ hasText: 'Standup' })
    .first();
const mine = (page: Page) => page.locator('.schedule-block-mine').filter({ hasText: 'Design crit' }).first();
const hour = (page: Page) => page.locator('.schedule-hour').first();

test.describe('schedule dark theme', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(mine(page)).toBeVisible();
    await expect(other(page)).toBeVisible();
  });

  test('AC-SSID-01 schedule box is dark', async ({ page }) => {
    expect((await colours(box(page))).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-SSID-02 other booking block is dark', async ({ page }) => {
    const c = await colours(other(page));
    expect(c.background).toBe('rgb(30, 58, 138)');
    expect(c.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-SSID-03 own booking block is dark', async ({ page }) => {
    const c = await colours(mine(page));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
  });

  test('AC-SSID-04 now-line is dark', async ({ page }) => {
    const now = page.locator('.schedule-now').first();
    await expect(now).toBeAttached();
    expect((await colours(now)).background).toBe('rgb(248, 113, 113)');
  });

  test('AC-SSID-05 hour labels are dark', async ({ page }) => {
    expect((await colours(hour(page))).color).toBe('rgb(161, 161, 170)');
  });

  test('AC-SSID-06 Schedule dark pairs reach 4.5:1', async ({ page }) => {
    const surface = (await colours(box(page))).background;
    const o = await colours(other(page));
    const m = await colours(mine(page));
    const h = await colours(hour(page));
    expect(contrast(o.color, o.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(m.color, m.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(h.color, surface)).toBeGreaterThanOrEqual(4.5);
  });
});

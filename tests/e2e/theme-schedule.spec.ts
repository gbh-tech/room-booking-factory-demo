import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
// Read-only: the e2e database is shared, so this spec never writes and never counts rows.
test.describe('schedule in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(page.locator('.schedule-block').first()).toBeVisible();
  });

  const other = (page: import('@playwright/test').Page) =>
    page.locator('.schedule-block:not(.schedule-block-mine)', { hasText: 'Standup' }).first();
  const mine = (page: import('@playwright/test').Page) =>
    page.locator('.schedule-block-mine', { hasText: 'Design crit' }).first();

  test('AC-SSID-01 schedule box', async ({ page }) => {
    expect((await colours(page.locator('.schedule-box'))).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-SSID-02 other booking block', async ({ page }) => {
    const c = await colours(other(page));
    expect(c.background).toBe('rgb(30, 58, 138)');
    expect(c.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-SSID-03 own booking block', async ({ page }) => {
    const c = await colours(mine(page));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
  });

  test('AC-SSID-04 now line', async ({ page }) => {
    const now = page.locator('.schedule-now').first();
    await expect(now).toBeAttached();
    expect((await colours(now)).background).toBe('rgb(248, 113, 113)');
  });

  test('AC-SSID-05 hour labels', async ({ page }) => {
    for (const hour of await page.locator('.schedule-hour').all()) {
      expect((await colours(hour)).color).toBe('rgb(161, 161, 170)');
    }
  });

  test('AC-SSID-06 schedule pairs reach 4.5:1', async ({ page }) => {
    const o = await colours(other(page));
    const m = await colours(mine(page));
    const box = await colours(page.locator('.schedule-box'));
    const hour = await colours(page.locator('.schedule-hour').first());
    expect(contrast(o.color, o.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(m.color, m.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hour.color, box.background)).toBeGreaterThanOrEqual(4.5);
  });
});

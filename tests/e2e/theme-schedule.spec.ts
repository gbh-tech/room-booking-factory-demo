import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
test.describe('schedule in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible();
    await expect(page.locator('.schedule-box')).toBeVisible();
  });

  const standup = (page: import('@playwright/test').Page) =>
    page.locator('.schedule-block:not(.schedule-block-mine)', { hasText: 'Standup' }).first();
  const crit = (page: import('@playwright/test').Page) =>
    page.locator('.schedule-block-mine', { hasText: 'Design crit' }).first();

  test('AC-SSID-01 dark schedule box', async ({ page }) => {
    expect((await colours(page.locator('.schedule-box'))).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-SSID-02 dark booked block', async ({ page }) => {
    const c = await colours(standup(page));
    expect(c.background).toBe('rgb(30, 58, 138)');
    expect(c.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-SSID-03 dark own booking block', async ({ page }) => {
    const c = await colours(crit(page));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
  });

  test('AC-SSID-04 dark now-line', async ({ page }) => {
    expect((await colours(page.locator('.schedule-now').first())).background).toBe('rgb(248, 113, 113)');
  });

  test('AC-SSID-05 dark hour labels', async ({ page }) => {
    expect((await colours(page.locator('.schedule-hour').first())).color).toBe('rgb(161, 161, 170)');
  });

  test('AC-SSID-06 dark schedule text pairs reach 4.5:1', async ({ page }) => {
    const box = (await colours(page.locator('.schedule-box'))).background;
    const s = await colours(standup(page));
    const m = await colours(crit(page));
    const h = await colours(page.locator('.schedule-hour').first());
    expect(contrast(s.color, s.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(m.color, m.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(h.color, box)).toBeGreaterThanOrEqual(4.5);
  });
});

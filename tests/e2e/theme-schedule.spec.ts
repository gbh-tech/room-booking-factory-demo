import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

// Read-only: no bookings are created or cancelled. Clock: APP_NOW=2026-12-01T10:40.
test.describe('schedule in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  async function open(page: Page) {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(page.locator('.schedule-block-mine', { hasText: 'Design crit' }).first()).toBeVisible();
  }

  const standup = (page: Page) =>
    page.locator('.schedule-block:not(.schedule-block-mine)').filter({ hasText: 'Standup' }).first();
  const mine = (page: Page) => page.locator('.schedule-block-mine', { hasText: 'Design crit' }).first();

  test('AC-SSID-01 schedule box', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator('.schedule-box').first())).background).toBe('rgb(24, 24, 27)');
  });

  test("AC-SSID-02 other user's block", async ({ page }) => {
    await open(page);
    const c = await colours(standup(page));
    expect(c.background).toBe('rgb(30, 58, 138)');
    expect(c.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-SSID-03 own block', async ({ page }) => {
    await open(page);
    const c = await colours(mine(page));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
  });

  test('AC-SSID-04 now line', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator('.schedule-now').first())).background).toBe('rgb(248, 113, 113)');
  });

  test('AC-SSID-05 hour labels', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator('.schedule-hour').first())).color).toBe('rgb(161, 161, 170)');
  });

  test('AC-SSID-06 schedule pairs reach 4.5:1', async ({ page }) => {
    await open(page);
    const other = await colours(standup(page));
    const own = await colours(mine(page));
    const hour = await colours(page.locator('.schedule-hour').first());
    const box = await colours(page.locator('.schedule-box').first());
    expect(contrast(other.color, other.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(own.color, own.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hour.color, box.background)).toBeGreaterThanOrEqual(4.5);
  });
});

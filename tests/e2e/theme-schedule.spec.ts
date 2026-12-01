import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

// Read-only: the server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
const BOX_BACKGROUND = 'rgb(24, 24, 27)';

async function openSchedule(page: Page) {
  await page.goto('/#/schedule?date=2026-12-01');
  await expect(page.locator('.schedule-block').first()).toBeVisible();
}

const others = (page: Page) => page.locator('.schedule-block:not(.schedule-block-mine)', { hasText: 'Standup' }).first();
const mine = (page: Page) => page.locator('.schedule-block-mine', { hasText: 'Design crit' }).first();

test.describe('schedule in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test('AC-SSID-01 schedule box', async ({ page }) => {
    await openSchedule(page);
    expect((await colours(page.locator('.schedule-box'))).background).toBe(BOX_BACKGROUND);
  });

  test("AC-SSID-02 other's booking block", async ({ page }) => {
    await openSchedule(page);
    expect(await colours(others(page))).toEqual({ background: 'rgb(30, 58, 138)', color: 'rgb(147, 197, 253)' });
  });

  test('AC-SSID-03 own booking block', async ({ page }) => {
    await openSchedule(page);
    expect(await colours(mine(page))).toEqual({ background: 'rgb(96, 165, 250)', color: 'rgb(11, 18, 32)' });
  });

  test('AC-SSID-04 now-line', async ({ page }) => {
    await openSchedule(page);
    const now = page.locator('.schedule-now').first();
    await expect(now).toBeAttached();
    expect((await colours(now)).background).toBe('rgb(248, 113, 113)');
  });

  test('AC-SSID-05 hour labels', async ({ page }) => {
    await openSchedule(page);
    expect((await colours(page.locator('.schedule-hour').first())).color).toBe('rgb(161, 161, 170)');
  });

  test('AC-SSID-06 schedule text pairs reach 4.5:1', async ({ page }) => {
    await openSchedule(page);
    const other = await colours(others(page));
    const own = await colours(mine(page));
    const hour = await colours(page.locator('.schedule-hour').first());
    expect(contrast(other.color, other.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(own.color, own.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hour.color, BOX_BACKGROUND)).toBeGreaterThanOrEqual(4.5);
  });
});

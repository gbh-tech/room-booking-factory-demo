import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

test.beforeEach(async ({ page }) => {
  await page.goto('/#/schedule?date=2026-12-01');
  await page.locator('.schedule-row').first().waitFor({ state: 'visible' });
});

const atlas = (page: import('@playwright/test').Page) => page.locator('.schedule-row[data-room-id="1"]');
const standup = (page: import('@playwright/test').Page) =>
  atlas(page).locator('.schedule-block:not(.schedule-block-mine)', { hasText: 'Standup' }).first();
const mine = (page: import('@playwright/test').Page) => atlas(page).locator('.schedule-block-mine').first();

test('AC-SSID-01 schedule box', async ({ page }) => {
  expect((await colours(page.locator('.schedule-box').first())).background).toBe('rgb(24, 24, 27)');
});

test('AC-SSID-02 other booking block', async ({ page }) => {
  const c = await colours(standup(page));
  expect(c.background).toBe('rgb(30, 58, 138)');
  expect(c.color).toBe('rgb(147, 197, 253)');
});

test('AC-SSID-03 own booking block', async ({ page }) => {
  const c = await colours(mine(page));
  expect(c.background).toBe('rgb(96, 165, 250)');
  expect(c.color).toBe('rgb(11, 18, 32)');
});

test('AC-SSID-04 now line', async ({ page }) => {
  expect((await colours(page.locator('.schedule-now').first())).background).toBe('rgb(248, 113, 113)');
});

test('AC-SSID-05 hour labels', async ({ page }) => {
  expect((await colours(page.locator('.schedule-hour').first())).color).toBe('rgb(161, 161, 170)');
});

test('AC-SSID-06 schedule text pairs reach 4.5:1', async ({ page }) => {
  const box = await colours(page.locator('.schedule-box').first());
  const hour = await colours(page.locator('.schedule-hour').first());
  const other = await colours(standup(page));
  const own = await colours(mine(page));
  expect(contrast(other.color, other.background)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(own.color, own.background)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(hour.color, box.background)).toBeGreaterThanOrEqual(4.5);
});

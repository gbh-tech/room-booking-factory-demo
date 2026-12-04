import { expect, test, type Page } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

const atlas = (page: Page) => page.locator('.schedule-row[data-room-id="1"]');
const standup = (page: Page) => atlas(page).locator('.schedule-block', { hasText: 'Standup' });
const crit = (page: Page) => atlas(page).locator('.schedule-block', { hasText: 'Design crit' });

async function openSchedule(page: Page) {
  await page.goto('/#/schedule?date=2026-12-01');
  await expect(crit(page)).toBeVisible();
  await expect(standup(page)).toBeVisible();
}

test.describe('Schedule screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await openSchedule(page);
  });

  test('AC-RTSID-01 schedule box colour', async ({ page }) => {
    const c = await colours(page.locator('.schedule-box'));
    expect(c.background).toBe('rgb(24, 24, 27)');
  });

  test("AC-RTSID-02 other people's booking colours", async ({ page }) => {
    await expect(standup(page)).not.toHaveClass(/schedule-block-mine/);
    const c = await colours(standup(page));
    expect(c.background).toBe('rgb(30, 58, 138)');
    expect(c.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-RTSID-03 own booking colours', async ({ page }) => {
    const c = await colours(page.locator('.schedule-block-mine', { hasText: 'Design crit' }));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
  });

  test('AC-RTSID-04 now-line colour', async ({ page }) => {
    const now = page.locator('.schedule-now').first();
    await expect(now).toBeAttached();
    const c = await colours(now);
    expect(c.background).toBe('rgb(248, 113, 113)');
  });

  test('AC-RTSID-05 hour label colour', async ({ page }) => {
    const c = await colours(page.locator('.schedule-hour').first());
    expect(c.color).toBe('rgb(161, 161, 170)');
  });

  test('AC-RTSID-06 contrast of every text pair', async ({ page }) => {
    const box = await colours(page.locator('.schedule-box'));
    const other = await colours(standup(page));
    const mine = await colours(page.locator('.schedule-block-mine', { hasText: 'Design crit' }));
    const hour = await colours(page.locator('.schedule-hour').first());
    expect(contrast(other.color, other.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(mine.color, mine.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hour.color, box.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('Schedule screen with a saved dark choice', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-RTSID-07 saved dark wins over light device', async ({ page }) => {
    await openSchedule(page);
    await setTheme(page, 'dark');
    const c = await colours(page.locator('.schedule-box'));
    expect(c.background).toBe('rgb(24, 24, 27)');
  });
});

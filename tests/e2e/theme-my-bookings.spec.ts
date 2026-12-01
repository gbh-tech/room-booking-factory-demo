import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
// Read-only: the database is shared with my-bookings.spec.ts, so only the first row is asserted.
const tabs = '.mb-tabs';
const selected = ".mb-tab[aria-selected='true']";

async function open(page: import('@playwright/test').Page) {
  await page.goto('/#/my-bookings');
  await expect(page.locator('.mb-row').first()).toBeVisible();
}

test.describe('my bookings dark theme', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  test.beforeEach(({ page }) => open(page));

  test('AC-MBSID-01 tab bar is dark', async ({ page }) => {
    expect((await colours(page.locator(tabs))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-MBSID-02 selected tab stands out in dark', async ({ page }) => {
    const c = await colours(page.locator(selected));
    expect(c.background).toBe('rgb(63, 63, 70)');
    expect(c.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-MBSID-03 booking cards are dark', async ({ page }) => {
    const rows = page.locator('.mb-row');
    const backgrounds = await rows.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
    for (const background of backgrounds) expect(background).toBe('rgb(24, 24, 27)');
  });

  test('AC-MBSID-04 date badge is dark', async ({ page }) => {
    const c = await colours(page.locator('.mb-date').first());
    expect(c.background).toBe('rgb(23, 37, 84)');
    expect(c.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-MBSID-05 cancel action is dark', async ({ page }) => {
    expect((await colours(page.locator('.mb-cancel').first())).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-MBSID-06 My bookings dark pairs reach 4.5:1', async ({ page }) => {
    for (const locator of [page.locator(selected), page.locator('.mb-date').first(), page.locator('.mb-cancel').first()]) {
      const c = await colours(locator);
      expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe('my bookings light theme', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-MBSID-07 light selected tab is unchanged', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator(selected))).background).toBe('rgb(255, 255, 255)');
  });
});

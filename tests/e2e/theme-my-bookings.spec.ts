import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

const SELECTED_TAB = ".mb-tab[aria-selected='true']";

test.describe('My bookings in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/my-bookings');
    await expect(page.locator('.mb-row').first()).toBeVisible();
  });

  test('AC-MBSID-01 tab bar', async ({ page }) => {
    expect((await colours(page.locator('.mb-tabs'))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-MBSID-02 selected tab', async ({ page }) => {
    const tab = await colours(page.locator(SELECTED_TAB));
    expect(tab.background).toBe('rgb(63, 63, 70)');
    expect(tab.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-MBSID-03 booking cards', async ({ page }) => {
    for (const row of await page.locator('.mb-row').all()) {
      expect((await colours(row)).background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-MBSID-04 date badge', async ({ page }) => {
    const date = await colours(page.locator('.mb-date').first());
    expect(date.background).toBe('rgb(23, 37, 84)');
    expect(date.color).toBe('rgb(147, 197, 253)');
  });

  test('AC-MBSID-05 cancel text', async ({ page }) => {
    expect((await colours(page.locator('.mb-cancel').first())).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-MBSID-06 my bookings pairs reach 4.5:1', async ({ page }) => {
    const tab = await colours(page.locator(SELECTED_TAB));
    const date = await colours(page.locator('.mb-date').first());
    const cancel = await colours(page.locator('.mb-cancel').first());
    expect(contrast(tab.color, tab.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(date.color, date.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(cancel.color, 'rgb(24, 24, 27)')).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('My bookings in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-MBSID-07 light selected tab unchanged', async ({ page }) => {
    await page.goto('/#/my-bookings');
    await expect(page.locator('.mb-row').first()).toBeVisible();
    expect((await colours(page.locator(SELECTED_TAB))).background).toBe('rgb(255, 255, 255)');
  });
});

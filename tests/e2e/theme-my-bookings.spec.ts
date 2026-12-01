import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

test.describe('My bookings screen in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/my-bookings');
    await page.locator('.mb-row').first().waitFor();
  });

  test('AC-MBSID-01 tab bar', async ({ page }) => {
    expect((await colours(page.locator('.mb-tabs'))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-MBSID-02 selected tab', async ({ page }) => {
    const tab = page.locator('.mb-tab[aria-selected="true"]');
    expect(await colours(tab)).toEqual({ background: 'rgb(63, 63, 70)', color: 'rgb(244, 244, 245)' });
  });

  test('AC-MBSID-03 booking cards', async ({ page }) => {
    for (const row of await page.locator('.mb-row').all()) {
      expect((await colours(row)).background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-MBSID-04 date badge', async ({ page }) => {
    expect(await colours(page.locator('.mb-date').first())).toEqual({
      background: 'rgb(23, 37, 84)',
      color: 'rgb(147, 197, 253)',
    });
  });

  test('AC-MBSID-05 cancel button', async ({ page }) => {
    expect((await colours(page.locator('.mb-cancel').first())).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-MBSID-06 my bookings pairs reach 4.5:1', async ({ page }) => {
    const pairs = [
      await colours(page.locator('.mb-tab[aria-selected="true"]')),
      await colours(page.locator('.mb-date').first()),
      await colours(page.locator('.mb-cancel').first()),
    ];
    for (const p of pairs) {
      expect(contrast(p.color, p.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe('My bookings screen in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-MBSID-07 light selected tab unchanged', async ({ page }) => {
    await page.goto('/#/my-bookings');
    const tab = page.locator('.mb-tab[aria-selected="true"]');
    await tab.waitFor();
    expect((await colours(tab)).background).toBe('rgb(255, 255, 255)');
  });
});

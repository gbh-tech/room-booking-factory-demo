import { expect, test, type Page } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

test.use({ viewport: { width: 1440, height: 900 } });

const SELECTED_TAB = ".mb-tab[aria-selected='true']";

async function open(page: Page) {
  await page.goto('/#/my-bookings');
  await expect(page.locator('.mb-row').first()).toBeVisible();
  expect(await page.locator('.mb-row').count()).toBeGreaterThanOrEqual(1);
}

test.describe('in dark', () => {
  test.use({ colorScheme: 'dark' });

  test('AC-MBSID-01 tab bar in dark', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator('.mb-tabs'))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-MBSID-02 selected tab in dark', async ({ page }) => {
    await open(page);
    expect(await colours(page.locator(SELECTED_TAB))).toEqual({
      color: 'rgb(244, 244, 245)',
      background: 'rgb(63, 63, 70)',
    });
  });

  test('AC-MBSID-03 booking cards in dark', async ({ page }) => {
    await open(page);
    const rows = page.locator('.mb-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      expect((await colours(rows.nth(i))).background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-MBSID-04 date badge in dark', async ({ page }) => {
    await open(page);
    expect(await colours(page.locator('.mb-date').first())).toEqual({
      color: 'rgb(147, 197, 253)',
      background: 'rgb(23, 37, 84)',
    });
  });

  test('AC-MBSID-05 cancel text in dark', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator('.mb-cancel').first())).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-MBSID-06 text pairs reach 4.5:1', async ({ page }) => {
    await open(page);
    for (const selector of [SELECTED_TAB, '.mb-date', '.mb-cancel']) {
      const { color, background } = await colours(page.locator(selector).first());
      expect(contrast(color, background), selector).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('AC-MBSID-08 selected tab unchanged with saved light', async ({ page }) => {
    await open(page);
    await setTheme(page, 'light');
    expect((await colours(page.locator(SELECTED_TAB))).background).toBe('rgb(255, 255, 255)');
  });
});

test.describe('on a light device', () => {
  test.use({ colorScheme: 'light' });

  test('AC-MBSID-07 selected tab unchanged on light device', async ({ page }) => {
    await open(page);
    expect((await colours(page.locator(SELECTED_TAB))).background).toBe('rgb(255, 255, 255)');
  });
});

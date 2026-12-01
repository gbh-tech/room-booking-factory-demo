import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

const viewport = { width: 1440, height: 900 };
const selectedTab = ".mb-tab[aria-selected='true']";

async function openMyBookings(page: Page) {
  await page.goto('/#/my-bookings');
  await expect(page.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
}

test.describe('my bookings in dark', () => {
  test.use({ viewport, colorScheme: 'dark' });

  test('AC-MBSID-01 tab bar', async ({ page }) => {
    await openMyBookings(page);
    expect((await colours(page.locator('.mb-tabs'))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-MBSID-02 selected tab', async ({ page }) => {
    await openMyBookings(page);
    expect(await colours(page.locator(selectedTab))).toEqual({
      background: 'rgb(63, 63, 70)',
      color: 'rgb(244, 244, 245)',
    });
  });

  test('AC-MBSID-03 row cards', async ({ page }) => {
    await openMyBookings(page);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    for (const row of await page.locator('.mb-row').all()) {
      expect((await colours(row)).background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-MBSID-04 date badge', async ({ page }) => {
    await openMyBookings(page);
    const date = page.locator('.mb-row').first().locator('.mb-date');
    await expect(date).toBeVisible();
    expect(await colours(date)).toEqual({
      background: 'rgb(23, 37, 84)',
      color: 'rgb(147, 197, 253)',
    });
  });

  test('AC-MBSID-05 cancel button', async ({ page }) => {
    await openMyBookings(page);
    const cancel = page.locator('.mb-row').first().locator('.mb-cancel');
    await expect(cancel).toBeVisible();
    expect((await colours(cancel)).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-MBSID-06 my bookings text pairs reach 4.5:1', async ({ page }) => {
    await openMyBookings(page);
    const row = page.locator('.mb-row').first();
    await expect(row).toBeVisible();
    const cancel = await colours(row.locator('.mb-cancel'));
    const cancelBg = cancel.background === 'rgba(0, 0, 0, 0)' ? (await colours(row)).background : cancel.background;
    const pairs = [
      await colours(page.locator(selectedTab)),
      await colours(row.locator('.mb-date')),
      { color: cancel.color, background: cancelBg },
    ];
    for (const pair of pairs) {
      expect(contrast(pair.color, pair.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe('my bookings in light', () => {
  test.use({ viewport, colorScheme: 'light' });

  test('AC-MBSID-07 light selected tab unchanged', async ({ page }) => {
    await openMyBookings(page);
    expect((await colours(page.locator(selectedTab))).background).toBe('rgb(255, 255, 255)');
  });
});

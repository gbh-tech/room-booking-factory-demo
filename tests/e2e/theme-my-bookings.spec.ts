import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

// Read-only: the e2e database is shared, so this spec never cancels or creates bookings and never counts rows.
async function openMyBookings(page: Page): Promise<void> {
  await page.goto('/#/my-bookings');
  await expect(page.locator('.mb-row').first()).toBeVisible();
}

const SELECTED_TAB = ".mb-tab[aria-selected='true']";

test.describe('my bookings in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test('AC-MBSID-01 tab bar', async ({ page }) => {
    await openMyBookings(page);
    expect((await colours(page.locator('.mb-tabs'))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-MBSID-02 selected tab', async ({ page }) => {
    await openMyBookings(page);
    expect(await colours(page.locator(SELECTED_TAB))).toEqual({
      background: 'rgb(63, 63, 70)',
      color: 'rgb(244, 244, 245)',
    });
  });

  test('AC-MBSID-03 row cards', async ({ page }) => {
    await openMyBookings(page);
    const rows = page.locator('.mb-row');
    const total = await rows.count();
    for (let i = 0; i < total; i += 1) {
      expect((await colours(rows.nth(i))).background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-MBSID-04 date badge', async ({ page }) => {
    await openMyBookings(page);
    expect(await colours(page.locator('.mb-date').first())).toEqual({
      background: 'rgb(23, 37, 84)',
      color: 'rgb(147, 197, 253)',
    });
  });

  test('AC-MBSID-05 Cancel text', async ({ page }) => {
    await openMyBookings(page);
    expect((await colours(page.locator('.mb-cancel').first())).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-MBSID-06 my bookings text pairs reach 4.5:1', async ({ page }) => {
    await openMyBookings(page);
    for (const selector of [SELECTED_TAB, '.mb-date', '.mb-cancel']) {
      const { color, background } = await colours(page.locator(selector).first());
      expect(contrast(color, background), selector).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe('my bookings in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-MBSID-07 light selected tab unchanged', async ({ page }) => {
    await openMyBookings(page);
    expect((await colours(page.locator(SELECTED_TAB))).background).toBe('rgb(255, 255, 255)');
  });
});

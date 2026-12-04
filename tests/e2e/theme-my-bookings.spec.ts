import { expect, test, type Locator, type Page } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

async function open(page: Page) {
  await page.goto('/#/my-bookings');
  await expect(page.locator('.mb-row').first()).toBeVisible();
}

const selectedTab = (page: Page) => page.locator('.mb-tab[aria-selected="true"]');

async function eachColours(locator: Locator) {
  const count = await locator.count();
  expect(count).toBeGreaterThan(0);
  const all = [];
  for (let i = 0; i < count; i++) all.push(await colours(locator.nth(i)));
  return all;
}

test.describe('My bookings in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => open(page));

  test('AC-RMBID-01 tab bar colour', async ({ page }) => {
    expect((await colours(page.locator('.mb-tabs'))).background).toBe('rgb(31, 31, 35)');
  });

  test('AC-RMBID-02 selected tab colours', async ({ page }) => {
    const c = await colours(selectedTab(page));
    expect(c.background).toBe('rgb(63, 63, 70)');
    expect(c.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-RMBID-03 row card colour', async ({ page }) => {
    for (const c of await eachColours(page.locator('.mb-row'))) {
      expect(c.background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-RMBID-04 date badge colours', async ({ page }) => {
    for (const c of await eachColours(page.locator('.mb-date'))) {
      expect(c.background).toBe('rgb(23, 37, 84)');
      expect(c.color).toBe('rgb(147, 197, 253)');
    }
  });

  test('AC-RMBID-05 cancel text colour', async ({ page }) => {
    for (const c of await eachColours(page.locator('.mb-cancel'))) {
      expect(c.color).toBe('rgb(252, 165, 165)');
    }
  });

  test('AC-RMBID-06 contrast of every text pair', async ({ page }) => {
    const pairs = [await colours(selectedTab(page)), ...(await eachColours(page.locator('.mb-date')))];
    for (const p of pairs) expect(contrast(p.color, p.background)).toBeGreaterThanOrEqual(4.5);
    // Cancel is drawn on the row card behind it.
    const row = await colours(page.locator('.mb-row').first());
    for (const c of await eachColours(page.locator('.mb-cancel'))) {
      expect(contrast(c.color, row.background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('AC-RMBID-08 saved light wins over dark device', async ({ page }) => {
    await setTheme(page, 'light');
    expect((await colours(selectedTab(page))).background).toBe('rgb(255, 255, 255)');
  });
});

test.describe('My bookings in light', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-RMBID-07 selected tab unchanged in light', async ({ page }) => {
    await open(page);
    expect((await colours(selectedTab(page))).background).toBe('rgb(255, 255, 255)');
  });
});

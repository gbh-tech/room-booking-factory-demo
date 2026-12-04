import { expect, test, type Locator, type Page } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

const card = (page: Page, name: string) =>
  page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

async function eachColours(locator: Locator) {
  const count = await locator.count();
  expect(count).toBeGreaterThan(0);
  const all = [];
  for (let i = 0; i < count; i++) all.push(await colours(locator.nth(i)));
  return all;
}

test.describe('Rooms screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card').first()).toBeVisible();
    await expect(card(page, 'Harbor').locator('.status-pill.is-free')).toBeVisible();
  });

  test('AC-BRID-01 free pill colours', async ({ page }) => {
    const c = await colours(card(page, 'Harbor').locator('.status-pill.is-free'));
    expect(c.background).toBe('rgb(5, 46, 31)');
    expect(c.color).toBe('rgb(110, 231, 183)');
  });

  test('AC-BRID-02 busy pill colours', async ({ page }) => {
    const c = await colours(card(page, 'Atlas').locator('.status-pill.is-busy'));
    expect(c.background).toBe('rgb(43, 29, 5)');
    expect(c.color).toBe('rgb(252, 211, 77)');
  });

  test('AC-BRID-03 Book button colours', async ({ page }) => {
    for (const c of await eachColours(page.locator('.room-book'))) {
      expect(c.color).toBe('rgb(96, 165, 250)');
      expect(c.background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-BRID-04 tag colours', async ({ page }) => {
    for (const c of await eachColours(page.locator('.room-tags li'))) {
      expect(c.color).toBe('rgb(212, 212, 216)');
      expect(c.background).toBe('rgb(31, 31, 35)');
    }
  });

  test('AC-BRID-05 contrast of every pair', async ({ page }) => {
    const pairs = [
      await colours(card(page, 'Harbor').locator('.status-pill.is-free')),
      await colours(card(page, 'Atlas').locator('.status-pill.is-busy')),
      ...(await eachColours(page.locator('.room-book'))),
      ...(await eachColours(page.locator('.room-tags li'))),
    ];
    for (const p of pairs) expect(contrast(p.color, p.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('Rooms screen theme choice', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-BRID-06 saved dark wins over light device', async ({ page }) => {
    await page.goto('/#/rooms');
    const pill = card(page, 'Harbor').locator('.status-pill.is-free');
    await expect(pill).toBeVisible();
    await setTheme(page, 'dark');
    expect((await colours(pill)).background).toBe('rgb(5, 46, 31)');
  });
});

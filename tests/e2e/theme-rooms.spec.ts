import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

test.describe('Rooms screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
    await expect(page.locator('.room-card')).toHaveCount(6);
  });

  const card = (page: import('@playwright/test').Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

  const MIN = 4.5;

  test('AC-RSID-01 dark free pill', async ({ page }) => {
    const c = await colours(card(page, 'Harbor').locator('.status-pill.is-free'));
    expect(c.background).toBe('rgb(5, 46, 31)');
    expect(c.color).toBe('rgb(110, 231, 183)');
  });

  test('AC-RSID-02 dark busy pill', async ({ page }) => {
    const c = await colours(card(page, 'Atlas').locator('.status-pill.is-busy'));
    expect(c.background).toBe('rgb(43, 29, 5)');
    expect(c.color).toBe('rgb(252, 211, 77)');
  });

  test('AC-RSID-03 dark Book buttons', async ({ page }) => {
    const buttons = page.locator('.room-book');
    const n = await buttons.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const c = await colours(buttons.nth(i));
      expect(c.color).toBe('rgb(96, 165, 250)');
      expect(c.background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-RSID-04 dark room tags', async ({ page }) => {
    const tags = page.locator('.room-tags li');
    const n = await tags.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const c = await colours(tags.nth(i));
      expect(c.color).toBe('rgb(212, 212, 216)');
      expect(c.background).toBe('rgb(31, 31, 35)');
    }
  });

  test('AC-RSID-05 dark rooms pairs reach 4.5:1', async ({ page }) => {
    const targets = [
      card(page, 'Harbor').locator('.status-pill.is-free'),
      card(page, 'Atlas').locator('.status-pill.is-busy'),
      ...(await page.locator('.room-book').all()),
      ...(await page.locator('.room-tags li').all()),
    ];
    for (const target of targets) {
      const c = await colours(target);
      expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(MIN);
    }
  });
});

import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

test.describe('Rooms screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card').first()).toBeVisible();
  });

  const card = (page: Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

  const pairs = (page: Page) => [
    card(page, 'Harbor').locator('.status-pill.is-free'),
    card(page, 'Atlas').locator('.status-pill.is-busy'),
    page.locator('.room-book').first(),
    page.locator('.room-tags li').first(),
  ];

  test('AC-RSID-01 free pill', async ({ page }) => {
    const c = await colours(card(page, 'Harbor').locator('.status-pill.is-free'));
    expect(c).toEqual({ color: 'rgb(110, 231, 183)', background: 'rgb(5, 46, 31)' });
  });

  test('AC-RSID-02 busy pill', async ({ page }) => {
    const c = await colours(card(page, 'Atlas').locator('.status-pill.is-busy'));
    expect(c).toEqual({ color: 'rgb(252, 211, 77)', background: 'rgb(43, 29, 5)' });
  });

  test('AC-RSID-03 room book buttons', async ({ page }) => {
    for (const button of await page.locator('.room-book').all()) {
      expect(await colours(button)).toEqual({ color: 'rgb(96, 165, 250)', background: 'rgb(24, 24, 27)' });
    }
  });

  test('AC-RSID-04 room tags', async ({ page }) => {
    for (const tag of await page.locator('.room-tags li').all()) {
      expect(await colours(tag)).toEqual({ color: 'rgb(212, 212, 216)', background: 'rgb(31, 31, 35)' });
    }
  });

  test('AC-RSID-05 rooms text pairs reach 4.5:1', async ({ page }) => {
    for (const locator of pairs(page)) {
      const c = await colours(locator);
      expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

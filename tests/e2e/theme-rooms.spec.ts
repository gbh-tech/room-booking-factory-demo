import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

test.describe('Rooms screen in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card').first()).toBeVisible();
  });

  const card = (page: Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

  const BOOK = { color: 'rgb(96, 165, 250)', background: 'rgb(24, 24, 27)' };
  const TAG = { color: 'rgb(212, 212, 216)', background: 'rgb(31, 31, 35)' };

  test('AC-RSID-01 free pill', async ({ page }) => {
    const pill = card(page, 'Harbor').locator('.status-pill.is-free');
    expect(await colours(pill)).toEqual({ color: 'rgb(110, 231, 183)', background: 'rgb(5, 46, 31)' });
  });

  test('AC-RSID-02 busy pill', async ({ page }) => {
    const pill = card(page, 'Atlas').locator('.status-pill.is-busy');
    expect(await colours(pill)).toEqual({ color: 'rgb(252, 211, 77)', background: 'rgb(43, 29, 5)' });
  });

  test('AC-RSID-03 book buttons', async ({ page }) => {
    for (const button of await page.locator('.room-book').all()) {
      expect(await colours(button)).toEqual(BOOK);
    }
  });

  test('AC-RSID-04 room tags', async ({ page }) => {
    for (const tag of await page.locator('.room-tags li').all()) {
      expect(await colours(tag)).toEqual(TAG);
    }
  });

  test('AC-RSID-05 rooms pairs reach 4.5:1', async ({ page }) => {
    const pairs = [
      await colours(card(page, 'Harbor').locator('.status-pill.is-free')),
      await colours(card(page, 'Atlas').locator('.status-pill.is-busy')),
      await colours(page.locator('.room-book').first()),
      await colours(page.locator('.room-tags li').first()),
    ];
    for (const { color, background } of pairs) {
      expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

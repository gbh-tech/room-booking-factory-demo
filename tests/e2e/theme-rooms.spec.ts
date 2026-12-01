import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

const FREE = { color: 'rgb(110, 231, 183)', background: 'rgb(5, 46, 31)' };
const BUSY = { color: 'rgb(252, 211, 77)', background: 'rgb(43, 29, 5)' };
const BOOK = { color: 'rgb(96, 165, 250)', background: 'rgb(24, 24, 27)' };
const TAG = { color: 'rgb(212, 212, 216)', background: 'rgb(31, 31, 35)' };

test.describe('Rooms screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card').first()).toBeVisible();
  });

  const card = (page: Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

  test('AC-RSID-01 free pill', async ({ page }) => {
    const pill = card(page, 'Harbor').locator('.status-pill.is-free');
    await expect(pill).toBeVisible();
    expect(await colours(pill)).toEqual(FREE);
  });

  test('AC-RSID-02 busy pill', async ({ page }) => {
    const pill = card(page, 'Atlas').locator('.status-pill.is-busy');
    await expect(pill).toBeVisible();
    expect(await colours(pill)).toEqual(BUSY);
  });

  test('AC-RSID-03 Book buttons', async ({ page }) => {
    for (const button of await page.locator('.room-book').all()) {
      expect(await colours(button)).toEqual(BOOK);
    }
  });

  test('AC-RSID-04 equipment tags', async ({ page }) => {
    for (const tag of await page.locator('.room-tags li').all()) {
      expect(await colours(tag)).toEqual(TAG);
    }
  });

  test('AC-RSID-05 rooms text pairs reach 4.5:1', async ({ page }) => {
    const pairs = [
      await colours(card(page, 'Harbor').locator('.status-pill.is-free')),
      await colours(card(page, 'Atlas').locator('.status-pill.is-busy')),
    ];
    for (const button of await page.locator('.room-book').all()) pairs.push(await colours(button));
    for (const tag of await page.locator('.room-tags li').all()) pairs.push(await colours(tag));
    for (const p of pairs) {
      expect(contrast(p.color, p.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme.ts';

test.describe('Rooms screen in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await page.locator('.room-card').first().waitFor();
  });

  const card = (page: import('@playwright/test').Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

  const FREE = { background: 'rgb(5, 46, 31)', color: 'rgb(110, 231, 183)' };
  const BUSY = { background: 'rgb(43, 29, 5)', color: 'rgb(252, 211, 77)' };
  const BOOK = { background: 'rgb(24, 24, 27)', color: 'rgb(96, 165, 250)' };
  const TAG = { background: 'rgb(31, 31, 35)', color: 'rgb(212, 212, 216)' };

  test('AC-RSID-01 free pill', async ({ page }) => {
    const pill = card(page, 'Harbor').locator('.status-pill.is-free');
    expect(await colours(pill)).toEqual(FREE);
  });

  test('AC-RSID-02 busy pill', async ({ page }) => {
    const pill = card(page, 'Atlas').locator('.status-pill.is-busy');
    expect(await colours(pill)).toEqual(BUSY);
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
    const targets = [
      card(page, 'Harbor').locator('.status-pill.is-free'),
      card(page, 'Atlas').locator('.status-pill.is-busy'),
      ...(await page.locator('.room-book').all()),
      ...(await page.locator('.room-tags li').all()),
    ];
    for (const target of targets) {
      const { color, background } = await colours(target);
      expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

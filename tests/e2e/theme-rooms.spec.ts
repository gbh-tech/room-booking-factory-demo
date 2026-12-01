import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

test.describe('Rooms screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await page.locator('.room-card').first().waitFor();
  });

  const pill = (page: import('@playwright/test').Page, room: string, state: string) =>
    page.locator('.room-card').filter({ hasText: room }).locator(`.status-pill.${state}`);

  async function all(locator: import('@playwright/test').Locator) {
    await locator.first().waitFor();
    const n = await locator.count();
    const out = [];
    for (let i = 0; i < n; i++) out.push(await colours(locator.nth(i)));
    return out;
  }

  test('AC-RSID-01 free pill is dark', async ({ page }) => {
    const c = await colours(pill(page, 'Harbor', 'is-free'));
    expect(c.background).toBe('rgb(5, 46, 31)');
    expect(c.color).toBe('rgb(110, 231, 183)');
  });

  test('AC-RSID-02 busy pill is dark', async ({ page }) => {
    const c = await colours(pill(page, 'Atlas', 'is-busy'));
    expect(c.background).toBe('rgb(43, 29, 5)');
    expect(c.color).toBe('rgb(252, 211, 77)');
  });

  test('AC-RSID-03 Book buttons are dark', async ({ page }) => {
    for (const c of await all(page.locator('.room-book'))) {
      expect(c.color).toBe('rgb(96, 165, 250)');
      expect(c.background).toBe('rgb(24, 24, 27)');
    }
  });

  test('AC-RSID-04 room tags are dark', async ({ page }) => {
    for (const c of await all(page.locator('.room-tags li'))) {
      expect(c.color).toBe('rgb(212, 212, 216)');
      expect(c.background).toBe('rgb(31, 31, 35)');
    }
  });

  test('AC-RSID-05 Rooms dark pairs reach 4.5:1', async ({ page }) => {
    const pairs = [
      await colours(pill(page, 'Harbor', 'is-free')),
      await colours(pill(page, 'Atlas', 'is-busy')),
      (await all(page.locator('.room-book')))[0],
      (await all(page.locator('.room-tags li')))[0],
    ];
    for (const p of pairs) expect(contrast(p.color, p.background)).toBeGreaterThanOrEqual(4.5);
  });
});

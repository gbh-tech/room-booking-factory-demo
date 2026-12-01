import { expect, test, type Page } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

const card = (page: Page, name: string) =>
  page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

const open = async (page: Page) => {
  await page.goto('/#/rooms');
  await expect(page.locator('.room-card').first()).toBeVisible();
};

const FREE = { background: 'rgb(5, 46, 31)', color: 'rgb(110, 231, 183)' };
const BUSY = { background: 'rgb(43, 29, 5)', color: 'rgb(252, 211, 77)' };
const BOOK = { background: 'rgb(24, 24, 27)', color: 'rgb(96, 165, 250)' };
const TAG = { background: 'rgb(31, 31, 35)', color: 'rgb(212, 212, 216)' };

test.describe('Rooms screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => open(page));

  test('AC-RSID-01 Harbor free pill in dark', async ({ page }) => {
    expect(await colours(card(page, 'Harbor').locator('.status-pill.is-free'))).toEqual(FREE);
  });

  test('AC-RSID-02 Atlas busy pill in dark', async ({ page }) => {
    expect(await colours(card(page, 'Atlas').locator('.status-pill.is-busy'))).toEqual(BUSY);
  });

  test('AC-RSID-03 book buttons in dark', async ({ page }) => {
    const buttons = page.locator('.room-book');
    const n = await buttons.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) expect(await colours(buttons.nth(i))).toEqual(BOOK);
  });

  test('AC-RSID-04 room tags in dark', async ({ page }) => {
    const tags = page.locator('.room-tags li');
    const n = await tags.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) expect(await colours(tags.nth(i))).toEqual(TAG);
  });

  test('AC-RSID-05 pairs reach 4.5:1', async ({ page }) => {
    const pairs = [
      await colours(card(page, 'Harbor').locator('.status-pill.is-free')),
      await colours(card(page, 'Atlas').locator('.status-pill.is-busy')),
      await colours(page.locator('.room-book').first()),
      await colours(page.locator('.room-tags li').first()),
    ];
    for (const p of pairs) expect(contrast(p.color, p.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('Rooms screen saved dark choice', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-RSID-06 saved dark wins over light device', async ({ page }) => {
    await open(page);
    await setTheme(page, 'dark');
    const pill = card(page, 'Harbor').locator('.status-pill.is-free');
    expect((await colours(pill)).background).toBe(FREE.background);
  });
});

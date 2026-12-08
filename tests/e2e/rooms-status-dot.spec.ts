import { expect, test, type Locator, type Page } from '@playwright/test';
import { setTheme } from './helpers/theme';

const card = (page: Page, name: string) =>
  page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

const dotBg = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);

async function open(page: Page) {
  await page.goto('/#/rooms');
  await expect(card(page, 'Harbor').locator('.status-pill.is-free')).toBeVisible();
}

test.describe('Rooms status dot', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-SDIRP-01 Atlas busy pill has a dot and unchanged text', async ({ page }) => {
    await open(page);
    const pill = card(page, 'Atlas').locator('.status-pill');
    await expect(pill.locator('.status-dot')).toHaveCount(1);
    await expect(pill).toHaveText('Busy until 12:30');
    expect(await pill.evaluate((el) => (el.firstElementChild as HTMLElement).className)).toBe('status-dot');
  });

  test('AC-SDIRP-02 Orchard free pill has a dot and unchanged text', async ({ page }) => {
    await open(page);
    const pill = card(page, 'Orchard').locator('.status-pill');
    await expect(pill.locator('.status-dot')).toHaveCount(1);
    await expect(pill).toHaveText('Free until end of day');
    expect(await pill.evaluate((el) => (el.firstElementChild as HTMLElement).className)).toBe('status-dot');
    await expect(card(page, 'Harbor').locator('.status-pill')).toHaveText('Free until 13:00');
  });

  test('AC-SDIRP-03 dot colours in light', async ({ page }) => {
    await open(page);
    const free = card(page, 'Harbor').locator('.status-dot');
    const busy = card(page, 'Atlas').locator('.status-dot');
    await expect(free).toBeVisible();
    await expect(busy).toBeVisible();
    expect(await dotBg(free)).toBe('rgb(6, 95, 70)');
    expect(await dotBg(busy)).toBe('rgb(220, 38, 38)');
  });

  test('AC-SDIRP-04 dot colours in device dark and saved dark', async ({ page, browser }) => {
    const dark = await browser.newPage({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });
    await open(dark);
    await expect(card(dark, 'Harbor').locator('.status-dot')).toBeVisible();
    await expect(card(dark, 'Atlas').locator('.status-dot')).toBeVisible();
    expect(await dotBg(card(dark, 'Harbor').locator('.status-dot'))).toBe('rgb(110, 231, 183)');
    expect(await dotBg(card(dark, 'Atlas').locator('.status-dot'))).toBe('rgb(248, 113, 113)');
    await dark.close();

    await open(page);
    await setTheme(page, 'dark');
    expect(await dotBg(card(page, 'Harbor').locator('.status-dot'))).toBe('rgb(110, 231, 183)');
    expect(await dotBg(card(page, 'Atlas').locator('.status-dot'))).toBe('rgb(248, 113, 113)');
  });

  test('AC-SDIRP-05 dot is 8px round with 8px gap', async ({ page }) => {
    await open(page);
    const pills = page.locator('.room-card .status-pill');
    expect(await pills.count()).toBe(6);
    for (let i = 0; i < 6; i++) {
      const pill = pills.nth(i);
      const dot = pill.locator('.status-dot');
      const s = await dot.evaluate((el) => {
        const c = getComputedStyle(el);
        return { w: c.width, h: c.height, r: c.borderTopLeftRadius, t: el.textContent };
      });
      expect(s.w).toBe('8px');
      expect(s.h).toBe('8px');
      expect(parseFloat(s.r)).toBeGreaterThanOrEqual(4);
      expect(s.t).toBe('');
      expect(await pill.evaluate((el) => getComputedStyle(el).columnGap)).toBe('8px');
    }
  });

  test('AC-SDIRP-06 dots are aria-hidden and card text is unchanged', async ({ page }) => {
    await open(page);
    const dots = page.locator('.room-card .status-dot');
    expect(await dots.count()).toBe(6);
    for (let i = 0; i < 6; i++) await expect(dots.nth(i)).toHaveAttribute('aria-hidden', 'true');
    const atlas = card(page, 'Atlas');
    await expect(atlas.getByRole('heading', { name: 'Atlas' })).toBeVisible();
    await expect(atlas.locator('.room-meta')).toHaveText(/^Floor \d+ · \d+ people$/);
    await expect(atlas.locator('.status-pill')).toHaveText('Busy until 12:30');
    await expect(atlas.locator('.room-tags li').first()).toBeVisible();
    await expect(atlas.locator('.room-next')).toBeVisible();
    await expect(atlas.getByRole('link', { name: 'Book Atlas' })).toHaveText('Book');
  });
});

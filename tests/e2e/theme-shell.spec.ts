import { expect, test } from '@playwright/test';
import { colours } from './helpers/theme';

async function openRooms(page: import('@playwright/test').Page) {
  await page.goto('/#/rooms');
  await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
}

test.describe('Header and page frame, dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await openRooms(page);
  });

  test('AC-HAPFID-01 body is dark', async ({ page }) => {
    const body = await colours(page.locator('body'));
    expect(body.background).toBe('rgb(15, 15, 17)');
    expect(body.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-HAPFID-02 header is dark', async ({ page }) => {
    const header = await colours(page.locator('.app-header'));
    expect(header.background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 active nav link is dark', async ({ page }) => {
    const link = page.locator(".nav-link[aria-current='page']");
    await expect(link).toHaveText('Rooms');
    const c = await colours(link);
    expect(c.background).toBe('rgb(23, 37, 84)');
    expect(c.color).toBe('rgb(96, 165, 250)');
  });

  test('AC-HAPFID-04 header Book a room button is dark', async ({ page }) => {
    const c = await colours(page.locator('.app-header .btn-primary'));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
  });
});

test.describe('Header and page frame, light', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-HAPFID-05 light body is unchanged', async ({ page }) => {
    await openRooms(page);
    const body = await colours(page.locator('body'));
    expect(body.background).toBe('rgb(247, 247, 248)');
    expect(body.color).toBe('rgb(24, 24, 27)');
  });
});

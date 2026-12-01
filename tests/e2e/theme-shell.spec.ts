import { expect, test } from '@playwright/test';
import { colours } from './helpers/theme';

async function openRooms(page: import('@playwright/test').Page) {
  await page.goto('/#/rooms');
  await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
}

test.describe('Header and page frame in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await openRooms(page);
  });

  test('AC-HAPFID-01 dark page background and text', async ({ page }) => {
    const body = await colours(page.locator('body'));
    expect(body.background).toBe('rgb(15, 15, 17)');
    expect(body.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-HAPFID-02 dark header background', async ({ page }) => {
    const header = await colours(page.locator('.app-header'));
    expect(header.background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 dark active nav link', async ({ page }) => {
    const link = await colours(page.locator(".nav-link[aria-current='page']"));
    expect(link.background).toBe('rgb(23, 37, 84)');
    expect(link.color).toBe('rgb(96, 165, 250)');
  });

  test('AC-HAPFID-04 dark header Book a room button', async ({ page }) => {
    const button = await colours(page.locator('.app-header .btn-primary'));
    expect(button.background).toBe('rgb(96, 165, 250)');
    expect(button.color).toBe('rgb(11, 18, 32)');
  });
});

test.describe('Header and page frame in light', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-HAPFID-05 light page background and text unchanged', async ({ page }) => {
    await openRooms(page);
    const body = await colours(page.locator('body'));
    expect(body.background).toBe('rgb(247, 247, 248)');
    expect(body.color).toBe('rgb(24, 24, 27)');
  });
});

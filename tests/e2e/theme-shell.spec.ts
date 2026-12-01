import { expect, test, type Page } from '@playwright/test';
import { colours } from './helpers/theme.ts';

const viewport = { width: 1440, height: 900 };

async function openRooms(page: Page) {
  await page.goto('/#/rooms');
  await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
}

test.describe('shell in dark', () => {
  test.use({ viewport, colorScheme: 'dark' });

  test('AC-HAPFID-01 dark body', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator('body'))).toEqual({
      background: 'rgb(15, 15, 17)',
      color: 'rgb(244, 244, 245)',
    });
  });

  test('AC-HAPFID-02 dark header', async ({ page }) => {
    await openRooms(page);
    expect((await colours(page.locator('.app-header'))).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 dark active nav link', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator(".nav-link[aria-current='page']"))).toEqual({
      background: 'rgb(23, 37, 84)',
      color: 'rgb(96, 165, 250)',
    });
  });

  test('AC-HAPFID-04 dark Book a room button', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator('.app-header .btn-primary'))).toEqual({
      background: 'rgb(96, 165, 250)',
      color: 'rgb(11, 18, 32)',
    });
  });
});

test.describe('shell in light', () => {
  test.use({ viewport, colorScheme: 'light' });

  test('AC-HAPFID-05 light body unchanged', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator('body'))).toEqual({
      background: 'rgb(247, 247, 248)',
      color: 'rgb(24, 24, 27)',
    });
  });
});

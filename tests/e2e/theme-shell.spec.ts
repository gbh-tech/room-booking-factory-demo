import { expect, test, type Page } from '@playwright/test';
import { colours } from './helpers/theme.ts';

async function openRooms(page: Page): Promise<void> {
  await page.goto('/#/rooms');
  await expect(page.locator('.room-card').first()).toBeVisible();
}

test.describe('shell in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test('AC-HAPFID-01 body is dark', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator('body'))).toEqual({
      background: 'rgb(15, 15, 17)',
      color: 'rgb(244, 244, 245)',
    });
  });

  test('AC-HAPFID-02 header is dark', async ({ page }) => {
    await openRooms(page);
    expect((await colours(page.locator('.app-header'))).background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 active nav link', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator(".nav-link[aria-current='page']"))).toEqual({
      background: 'rgb(23, 37, 84)',
      color: 'rgb(96, 165, 250)',
    });
  });

  test('AC-HAPFID-04 header Book a room button', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator('.app-header .btn-primary'))).toEqual({
      background: 'rgb(96, 165, 250)',
      color: 'rgb(11, 18, 32)',
    });
  });
});

test.describe('shell in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-HAPFID-05 light body unchanged', async ({ page }) => {
    await openRooms(page);
    expect(await colours(page.locator('body'))).toEqual({
      background: 'rgb(247, 247, 248)',
      color: 'rgb(24, 24, 27)',
    });
  });

  test('AC-HAPFID-06 follows a live device switch', async ({ page }) => {
    await openRooms(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect
      .poll(async () => (await colours(page.locator('body'))).background)
      .toBe('rgb(15, 15, 17)');
  });
});

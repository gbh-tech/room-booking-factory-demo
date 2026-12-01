import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

async function openRooms(page: import('@playwright/test').Page) {
  await page.goto('/#/rooms');
  await expect(page.locator('h1')).toHaveText('Rooms');
  await page.mouse.move(0, 0);
}

test.describe('shell in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test('AC-HAPFID-01 page frame is dark', async ({ page }) => {
    await openRooms(page);
    const body = await colours(page.locator('body'));
    expect(body.background).toBe('rgb(15, 15, 17)');
    expect(body.color).toBe('rgb(244, 244, 245)');
    expect(contrast(body.color, body.background)).toBeGreaterThanOrEqual(4.5);
  });

  test('AC-HAPFID-02 header is dark', async ({ page }) => {
    await openRooms(page);
    const header = await colours(page.locator('.app-header'));
    expect(header.background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 active nav link', async ({ page }) => {
    await openRooms(page);
    const link = page.locator(".nav-link[aria-current='page']");
    await expect(link).toHaveText('Rooms');
    const c = await colours(link);
    expect(c.background).toBe('rgb(23, 37, 84)');
    expect(c.color).toBe('rgb(96, 165, 250)');
    expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
  });

  test('AC-HAPFID-04 header Book a room button', async ({ page }) => {
    await openRooms(page);
    const c = await colours(page.locator('header.app-header .btn-primary'));
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
    expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('shell in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-HAPFID-05 light page frame unchanged', async ({ page }) => {
    await openRooms(page);
    const body = await colours(page.locator('body'));
    expect(body.background).toBe('rgb(247, 247, 248)');
    expect(body.color).toBe('rgb(24, 24, 27)');
  });
});

import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

test.describe('Shell in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
  });

  test('AC-HAPFID-01 page frame is dark', async ({ page }) => {
    const c = await colours(page.locator('body'));
    expect(c.background).toBe('rgb(15, 15, 17)');
    expect(c.color).toBe('rgb(244, 244, 245)');
    expect(contrast(c.background, c.color)).toBeGreaterThanOrEqual(4.5);
  });

  test('AC-HAPFID-02 header is dark', async ({ page }) => {
    const c = await colours(page.locator('.app-header'));
    expect(c.background).toBe('rgb(24, 24, 27)');
  });

  test('AC-HAPFID-03 active nav link', async ({ page }) => {
    const c = await colours(page.locator(".nav-link[aria-current='page']"));
    expect(c.background).toBe('rgb(23, 37, 84)');
    expect(c.color).toBe('rgb(96, 165, 250)');
    expect(contrast(c.background, c.color)).toBeGreaterThanOrEqual(4.5);
  });

  test('AC-HAPFID-04 header Book a room button', async ({ page }) => {
    const button = page.locator('.app-header .btn-primary');
    await page.mouse.move(0, 0);
    const c = await colours(button);
    expect(c.background).toBe('rgb(96, 165, 250)');
    expect(c.color).toBe('rgb(11, 18, 32)');
    expect(contrast(c.background, c.color)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('Shell in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-HAPFID-05 light page frame unchanged', async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
    const c = await colours(page.locator('body'));
    expect(c.background).toBe('rgb(247, 247, 248)');
    expect(c.color).toBe('rgb(24, 24, 27)');
  });
});

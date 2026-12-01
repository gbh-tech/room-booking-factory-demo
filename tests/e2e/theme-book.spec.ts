import { expect, test } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

const ROUTE = '/#/book?room=1&date=2026-12-01&start=13:00';

test.describe('book screen in dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test('AC-BARSID-01 title input', async ({ page }) => {
    await page.goto(ROUTE);
    const c = await colours(page.locator('#title'));
    expect(c.background).toBe('rgb(24, 24, 27)');
    expect(c.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-BARSID-02 title error colour', async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const error = page.locator('#title-error');
    await expect(error).toBeVisible();
    expect((await colours(error)).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-BARSID-03 disabled Confirm is readable', async ({ page }) => {
    await page.goto(ROUTE);
    const confirm = page.locator('#confirm');
    await expect(confirm).toBeEnabled();
    await page.evaluate(() => document.querySelector('#confirm')?.setAttribute('disabled', ''));
    const c = await colours(confirm);
    expect(c.background).toBe('rgb(31, 31, 35)');
    expect(c.color).toBe('rgb(161, 161, 170)');
    expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('book screen in light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-BARSID-04 light disabled Confirm unchanged', async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.locator('#confirm')).toBeEnabled();
    await page.evaluate(() => document.querySelector('#confirm')?.setAttribute('disabled', ''));
    expect((await colours(page.locator('#confirm'))).background).toBe('rgb(212, 212, 216)');
  });
});

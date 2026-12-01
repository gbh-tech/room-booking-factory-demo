import { expect, test } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

const URL = '/#/book?room=1&date=2026-12-01&start=13:00';

test.use({ viewport: { width: 1440, height: 900 } });

async function disableConfirm(page: import('@playwright/test').Page) {
  await page.locator('#confirm').evaluate((el) => el.setAttribute('disabled', ''));
}

test.describe('book in dark', () => {
  test.use({ colorScheme: 'dark' });

  test('AC-BARSID-01 title input in dark', async ({ page }) => {
    await page.goto(URL);
    const c = await colours(page.locator('#title'));
    expect(c.background).toBe('rgb(24, 24, 27)');
    expect(c.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-BARSID-02 title error in dark', async ({ page }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const error = page.locator('#title-error');
    await expect(error).toBeVisible();
    expect((await colours(error)).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-BARSID-03 disabled Confirm reaches 4.5:1 in dark', async ({ page }) => {
    await page.goto(URL);
    await disableConfirm(page);
    const c = await colours(page.locator('#confirm'));
    expect(c.background).toBe('rgb(31, 31, 35)');
    expect(c.color).toBe('rgb(161, 161, 170)');
    expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
  });

  test('AC-BARSID-05 disabled Confirm unchanged with saved light', async ({ page }) => {
    await page.goto(URL);
    await setTheme(page, 'light');
    await disableConfirm(page);
    expect((await colours(page.locator('#confirm'))).background).toBe('rgb(212, 212, 216)');
  });
});

test.describe('book on a light device', () => {
  test.use({ colorScheme: 'light' });

  test('AC-BARSID-04 disabled Confirm unchanged on light device', async ({ page }) => {
    await page.goto(URL);
    await disableConfirm(page);
    expect((await colours(page.locator('#confirm'))).background).toBe('rgb(212, 212, 216)');
  });
});

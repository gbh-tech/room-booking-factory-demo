import { expect, test } from '@playwright/test';
import { colours, contrast, setTheme } from './helpers/theme';

const BOOK = '/#/book?room=1&date=2026-12-01&start=13:00';

async function disableConfirm(page: import('@playwright/test').Page) {
  const confirm = page.locator('.form-actions .btn-primary');
  await confirm.evaluate((el) => el.setAttribute('disabled', ''));
  return confirm;
}

test.describe('book theme', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.describe('dark', () => {
    test.use({ colorScheme: 'dark' });

    test('AC-BARID-01 title field colours', async ({ page }) => {
      await page.goto(BOOK);
      const c = await colours(page.locator('#title'));
      expect(c.background).toBe('rgb(24, 24, 27)');
      expect(c.color).toBe('rgb(244, 244, 245)');
    });

    test('AC-BARID-02 title error colour', async ({ page }) => {
      await page.goto(BOOK);
      await page.locator('#title').fill('');
      await page.locator('#confirm').click();
      const error = page.locator('#title-error');
      await expect(error).toBeVisible();
      expect((await colours(error)).color).toBe('rgb(252, 165, 165)');
    });

    test('AC-BARID-03 disabled Confirm in dark', async ({ page }) => {
      await page.goto(BOOK);
      const confirm = await disableConfirm(page);
      const c = await colours(confirm);
      expect(c.background).toBe('rgb(31, 31, 35)');
      expect(c.color).toBe('rgb(161, 161, 170)');
      expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
    });

    test('AC-BARID-05 saved light wins over dark device', async ({ page }) => {
      await page.goto(BOOK);
      await setTheme(page, 'light');
      const confirm = await disableConfirm(page);
      expect((await colours(confirm)).background).toBe('rgb(212, 212, 216)');
    });
  });

  test.describe('light', () => {
    test.use({ colorScheme: 'light' });

    test('AC-BARID-04 disabled Confirm unchanged in light', async ({ page }) => {
      await page.goto(BOOK);
      const confirm = await disableConfirm(page);
      expect((await colours(confirm)).background).toBe('rgb(212, 212, 216)');
    });
  });
});

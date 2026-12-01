import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

const URL = '/#/book?room=1&date=2026-12-01&start=13:00';

async function open(page: Page) {
  await page.goto(URL);
  await expect(page.getByRole('heading', { name: 'Book a room' })).toBeVisible();
}

async function disableConfirm(page: Page) {
  const confirm = page.getByRole('button', { name: 'Confirm booking' });
  await confirm.evaluate((el) => el.setAttribute('disabled', ''));
  await expect(confirm).toBeDisabled();
  return confirm;
}

test.describe('dark', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } });

  test('AC-BARSID-01 dark title input', async ({ page }) => {
    await open(page);
    const c = await colours(page.locator('#title'));
    expect(c.background).toBe('rgb(24, 24, 27)');
    expect(c.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-BARSID-02 dark title error', async ({ page }) => {
    await open(page);
    await page.getByLabel('Meeting title').fill('');
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const error = page.locator('#title-error');
    await expect(error).toBeVisible();
    expect((await colours(error)).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-BARSID-03 dark disabled Confirm reaches 4.5:1', async ({ page }) => {
    await open(page);
    const c = await colours(await disableConfirm(page));
    expect(c.background).toBe('rgb(31, 31, 35)');
    expect(c.color).toBe('rgb(161, 161, 170)');
    expect(contrast(c.color, c.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('light', () => {
  test.use({ colorScheme: 'light', viewport: { width: 1440, height: 900 } });

  test('AC-BARSID-04 light disabled Confirm unchanged', async ({ page }) => {
    await open(page);
    const c = await colours(await disableConfirm(page));
    expect(c.background).toBe('rgb(212, 212, 216)');
  });
});

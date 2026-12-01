import { expect, test, type Page } from '@playwright/test';
import { colours, contrast } from './helpers/theme';

const ROUTE = '/#/book?room=1&date=2026-12-01&start=13:00';

async function openForm(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await expect(page.getByRole('heading', { level: 1, name: 'Book a room' })).toBeVisible();
}

function disableConfirm(page: Page): Promise<void> {
  return page.evaluate(() => document.querySelector('#confirm')!.setAttribute('disabled', ''));
}

test.describe('book screen in dark', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test('AC-BARSID-01 title input is dark', async ({ page }) => {
    await openForm(page);
    const title = await colours(page.locator('#title'));
    expect(title.background).toBe('rgb(24, 24, 27)');
    expect(title.color).toBe('rgb(244, 244, 245)');
  });

  test('AC-BARSID-02 title error is dark', async ({ page }) => {
    await openForm(page);
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const error = page.locator('#title-error');
    await expect(error).toBeVisible();
    expect((await colours(error)).color).toBe('rgb(252, 165, 165)');
  });

  test('AC-BARSID-03 disabled Confirm is readable in dark', async ({ page }) => {
    await openForm(page);
    await disableConfirm(page);
    const confirm = await colours(page.locator('#confirm'));
    expect(confirm.background).toBe('rgb(31, 31, 35)');
    expect(confirm.color).toBe('rgb(161, 161, 170)');
    expect(contrast(confirm.color, confirm.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('book screen in light', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });

  test('AC-BARSID-04 light disabled Confirm is unchanged', async ({ page }) => {
    await openForm(page);
    await disableConfirm(page);
    expect((await colours(page.locator('#confirm'))).background).toBe('rgb(212, 212, 216)');
  });
});

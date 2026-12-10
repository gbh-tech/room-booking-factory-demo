import { expect, test, type Page } from '@playwright/test';
import { colours, setTheme } from './helpers/theme';

const STANDUP = 'Standup, 9:00–9:30';
const CRIT = 'Design crit, 10:00–11:00';

const block = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dialog = (page: Page) => page.getByRole('dialog');

async function open(page: Page) {
  await page.goto('/#/schedule?date=2026-12-01');
  await expect(block(page, STANDUP)).toBeVisible();
}

test.describe('Schedule booking details', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await open(page);
  });

  test('AC-RD-01 clicking a booking shows its details', async ({ page }) => {
    await block(page, STANDUP).click();
    const d = dialog(page);
    await expect(d.getByRole('heading', { name: 'Standup' })).toBeVisible();
    await expect(d).toContainText('Atlas');
    await expect(d).toContainText('Tuesday, Dec 1');
    await expect(d).toContainText('9:00–9:30');
    await expect(d).toContainText('6 people');
  });

  test('AC-RD-02 notes are shown', async ({ page }) => {
    await block(page, CRIT).click();
    await expect(dialog(page)).toContainText('Bring mockups');
  });

  test('AC-RD-03 booking without notes says No notes', async ({ page }) => {
    await block(page, STANDUP).click();
    await expect(dialog(page)).toContainText('No notes');
  });

  test('AC-RD-04 own booking is marked, others are not', async ({ page }) => {
    await block(page, CRIT).click();
    await expect(dialog(page).getByText('Your booking')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Close' }).click();
    await block(page, STANDUP).click();
    await expect(dialog(page).getByText('Your booking')).toBeHidden();
  });

  test('AC-RD-05 Close hides the dialog and returns focus', async ({ page }) => {
    await block(page, STANDUP).click();
    await dialog(page).getByRole('button', { name: 'Close' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Schedule', level: 1 })).toBeVisible();
    await expect(page.locator('.schedule-date')).toHaveText('Tuesday, Dec 1');
    await expect(block(page, STANDUP)).toBeFocused();
  });

  test('AC-RD-06 Escape closes the dialog', async ({ page }) => {
    await block(page, STANDUP).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
  });

  test('AC-RD-07 keyboard opens the details', async ({ page }) => {
    await block(page, STANDUP).focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page).getByRole('heading', { name: 'Standup' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(block(page, STANDUP)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(dialog(page).getByRole('heading', { name: 'Standup' })).toBeVisible();
  });

  test('AC-RD-08 opening details does not open the booking form', async ({ page }) => {
    await block(page, STANDUP).click();
    await expect(dialog(page)).toBeVisible();
    expect(page.url()).toContain('#/schedule?date=2026-12-01');
    await expect(page.getByRole('heading', { name: 'Schedule', level: 1 })).toBeVisible();
  });

  test('AC-RD-09 dialog uses the dark surface', async ({ page }) => {
    await setTheme(page, 'dark');
    await block(page, STANDUP).click();
    const surface = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.background = 'var(--color-surface)';
      document.documentElement.append(probe);
      const bg = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return bg;
    });
    expect((await colours(dialog(page))).background).toBe(surface);
  });

  test('AC-RD-10 dialog fits a 390px screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await block(page, CRIT).click();
    const box = await dialog(page).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });

  test('AC-RD-11 legend explains booking clicks', async ({ page }) => {
    const legend = page.locator('.schedule-legend');
    await expect(legend).toContainText('Click a booking to see its details.');
    await expect(legend).toContainText('Click an empty slot to book it.');
  });
});

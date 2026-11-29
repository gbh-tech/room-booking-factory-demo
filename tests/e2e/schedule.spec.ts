import { expect, test, type Page } from '@playwright/test';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
const row = (page: Page, id: number) => page.locator(`.schedule-row[data-room-id="${id}"]`);

async function fractionOf(page: Page, block: ReturnType<Page['locator']>, track: ReturnType<Page['locator']>) {
  const b = await block.boundingBox();
  const t = await track.boundingBox();
  if (!b || !t) throw new Error('missing bounding box');
  return { left: (b.x - t.x) / t.width, width: b.width / t.width };
}

test.describe('schedule', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('AC-STDTOAR-01 one row per room with hour labels', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(page.locator('.schedule-row')).toHaveCount(6);
    const names = ['Atlas', 'Harbor', 'Summit', 'Cove', 'Orchard', 'Lighthouse'];
    for (const [i, name] of names.entries()) {
      const r = page.locator('.schedule-row').nth(i);
      await expect(r.locator('.schedule-room-name')).toHaveText(name);
      await expect(r.locator('.schedule-room-capacity')).toHaveText(/^\d+ people$/);
    }
    const hours = page.locator('.schedule-hour');
    await expect(hours).toHaveCount(10);
    await expect(hours.first()).toHaveText('8:00');
    await expect(hours.last()).toHaveText('17:00');
  });

  test('AC-STDTOAR-02 known booking appears in the right row and place', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const atlas = row(page, 1);
    const crit = atlas.locator('.schedule-block', { hasText: 'Design crit' });
    await expect(crit).toContainText('10:00–11:00');
    const f = await fractionOf(page, crit, atlas.locator('.schedule-track'));
    expect(Math.abs(f.left - 0.2)).toBeLessThan(0.01);
    expect(Math.abs(f.width - 0.1)).toBeLessThan(0.01);
  });

  test('AC-STDTOAR-03 own bookings are solid, others light', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const atlas = row(page, 1);
    await expect(atlas.locator('.schedule-block', { hasText: 'Design crit' })).toHaveClass(/schedule-block-mine/);
    await expect(atlas.locator('.schedule-block', { hasText: 'Standup' })).not.toHaveClass(/schedule-block-mine/);
  });

  test('AC-STDTOAR-04 now line only on today', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const atlas = row(page, 1);
    const now = atlas.locator('.schedule-now');
    await expect(now).toBeVisible();
    const f = await fractionOf(page, now, atlas.locator('.schedule-track'));
    expect(Math.abs(f.left - 0.2667)).toBeLessThan(0.01);
    await page.getByRole('button', { name: 'Next day' }).click();
    await expect(page.locator('.schedule-date')).toHaveText('Wednesday, Dec 2');
    await expect(page.locator('.schedule-now')).toHaveCount(0);
  });

  test('AC-STDTOAR-06 legend under the grid', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const legend = page.locator('.schedule-legend');
    for (const t of ['Booked', 'Your booking', 'Now, 10:40', 'Click an empty slot to book it.']) {
      await expect(legend).toContainText(t);
    }
    await page.goto('/#/schedule?date=2026-12-02');
    await expect(page.locator('.schedule-date')).toHaveText('Wednesday, Dec 2');
    await expect(page.locator('.schedule-legend')).not.toContainText('Now,');
  });

  test('AC-MBD-01 date label for the shown day', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(page.locator('.schedule-date')).toHaveText('Tuesday, Dec 1');
  });

  test('AC-MBD-02 next day changes the URL and the bookings', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(row(page, 1)).toContainText('Sprint review');
    await page.getByRole('button', { name: 'Next day' }).click();
    await expect(page).toHaveURL(/date=2026-12-02/);
    await expect(row(page, 6)).toContainText('Sprint planning');
    await expect(page.getByText('Sprint review')).toHaveCount(0);
  });

  test('AC-MBD-03 previous day moves back one day', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-02');
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(page).toHaveURL(/date=2026-12-01/);
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(page).toHaveURL(/date=2026-11-30/);
    await expect(page.locator('.schedule-date')).toHaveText('Monday, Nov 30');
  });

  test('AC-MBD-04 today returns to the server date', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-02');
    await page.getByRole('button', { name: 'Today' }).click();
    await expect(page).toHaveURL(/date=2026-12-01/);
    await expect(row(page, 1)).toContainText('Design crit');
  });

  test('AC-MBD-05 date survives a reload', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-02');
    await expect(row(page, 6)).toContainText('Sprint planning');
    await page.reload();
    await expect(page.locator('.schedule-date')).toHaveText('Wednesday, Dec 2');
    await expect(row(page, 6)).toContainText('Sprint planning');
  });

  test('AC-MBD-06 missing or invalid date falls back to today', async ({ page }) => {
    for (const hash of ['#/schedule', '#/schedule?date=2026-02-30']) {
      await page.goto(`/${hash}`);
      await expect(page.locator('.schedule-date')).toHaveText('Tuesday, Dec 1');
      await expect(page).toHaveURL(/#\/schedule\?date=2026-12-01$/);
    }
  });

  test('AC-SABFAES-01 click on empty slot opens the booking form', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const track = row(page, 3).locator('.schedule-track');
    const box = await track.boundingBox();
    if (!box) throw new Error('no track');
    // 12:40 is 280 of 600 minutes into the day.
    await page.mouse.click(box.x + box.width * (280 / 600), box.y + 10);
    await expect(page).toHaveURL(/#\/book\?room=3&date=2026-12-01&start=12:30$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Book a room' })).toBeVisible();
  });

  test('AC-SABFAES-05 booking form is prefilled (when MRB-5 form is on main)', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const track = row(page, 3).locator('.schedule-track');
    const box = await track.boundingBox();
    if (!box) throw new Error('no track');
    await page.mouse.click(box.x + box.width * (280 / 600), box.y + 10);
    await expect(page.getByRole('heading', { level: 1, name: 'Book a room' })).toBeVisible();
    const hasForm = (await page.locator('form').count()) > 0;
    test.skip(!hasForm, "MRB-5's booking form is still a stub on main");
    await expect(page.getByLabel('Room')).toHaveValue(/3|Summit/);
    await expect(page.getByLabel('Date')).toHaveValue('2026-12-01');
    await expect(page.getByLabel('Start')).toHaveValue('12:30');
  });

  test('AC-SABFAES-04 click on a booking does not open the form', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    await row(page, 1).locator('.schedule-block', { hasText: 'Design crit' }).click();
    await expect(page).toHaveURL(/#\/schedule/);
    await expect(page.getByRole('heading', { level: 1, name: 'Schedule' })).toBeVisible();
  });

  test('AC-STDTOAR-09 load failure shows a message', async ({ page }) => {
    await page.route('**/api/bookings*', (r) => r.fulfill({ status: 500 }));
    await page.goto('/#/schedule?date=2026-12-01');
    await expect(page.getByRole('alert')).toHaveText('Could not load the schedule.');
    await expect(page.getByRole('button', { name: 'Next day' })).toBeVisible();
    await expect(page.locator('.schedule-grid')).toHaveCount(0);
  });
});

test.describe('schedule at 390px', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('AC-STDTOAR-07 grid scrolls inside its box at 390px', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-01');
    const box = page.locator('.schedule-box');
    await expect(box).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await box.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    await box.evaluate((e) => {
      e.scrollLeft = e.scrollWidth;
    });
    await expect(page.locator('.schedule-hour', { hasText: '17:00' })).toBeInViewport();
  });
});

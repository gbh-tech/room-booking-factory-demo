import { expect, test } from '@playwright/test';

// APP_NOW is 2026-12-01T10:40 (seed day 0). Bookings are created only on dates without seed bookings
// (2026-12-08 and 2026-12-09, Orchard) so other specs' data stays intact. A rerun against a reused
// server finds those slots taken; CI reseeds.
const ATLAS = '#/book?room=1&date=2026-12-01&start=11:00';

for (const width of [1440, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('AC-ADB-04 shows the conflict while typing and disables confirm', async ({ page }) => {
      await page.goto(`/${ATLAS}`);
      await page.getByLabel('Number of people').fill('6');
      const start = page.getByLabel('Start');
      const alert = page.getByRole('alert');
      await expect(start).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByLabel('End')).toHaveAttribute('aria-invalid', 'true');
      await expect(start).toHaveAttribute('aria-describedby', 'conflict');
      await expect(alert).toContainText('Atlas is already booked 11:00–12:30');
      await expect(alert).toContainText('“Sprint review”');
      await expect(alert).toContainText('Summit or Orchard');
      await expect(page.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(width);
    });

    test(`prefilled state does not overflow at ${width}`, async ({ page }) => {
      await page.goto('/#/book?room=1&date=2026-12-01&start=13:00');
      await expect(page.getByLabel('End')).toHaveValue('14:00');
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(width);
    });
  });
}

test.describe('width 1440', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('AC-BAR-01 prefills room, date, start and end from the link', async ({ page }) => {
    await page.goto('/#/book?room=1&date=2026-12-01&start=13:00');
    await expect(page.getByLabel('Room')).toHaveValue('1');
    await expect(page.getByLabel('Room').locator('option:checked')).toHaveText('Atlas · 8 people');
    await expect(page.getByLabel('Date')).toHaveValue('2026-12-01');
    await expect(page.getByLabel('Start')).toHaveValue('13:00');
    await expect(page.getByLabel('End')).toHaveValue('14:00');
  });

  test('AC-BAR-02 every field has a label and rooms show capacity', async ({ page }) => {
    await page.goto('/#/book');
    for (const name of ['Meeting title', 'Room', 'Date', 'Start', 'End', 'Number of people', 'Notes']) {
      await expect(page.getByLabel(name)).toBeVisible();
    }
    await expect(page.getByLabel('Room').locator('option', { hasText: 'Atlas · 8 people' })).toHaveCount(1);
    await expect(page.getByLabel('Number of people')).toHaveValue('1');
    await expect(page.getByLabel('Start')).toHaveValue('');
  });

  test('AC-BAR-03 books a free slot and lands on My bookings', async ({ page }) => {
    await page.goto('/#/book?room=5&date=2026-12-09&start=14:00');
    await page.getByLabel('Meeting title').fill('Orchard planning');
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(page).toHaveURL(/#\/my-bookings\?booked=\d+$/);
    await expect(page.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
  });

  test('AC-BAR-11 shows the server\'s field message next to the field', async ({ page }) => {
    await page.goto('/#/book?room=4&date=2026-12-01&start=12:00');
    await page.getByLabel('Meeting title').fill('Too many');
    await page.getByLabel('Number of people').fill('5');
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const error = page.locator('#attendees-error');
    await expect(error).toBeVisible();
    await expect(error).toContainText('2 people');
    await expect(page.getByLabel('Number of people')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('button', { name: 'Confirm booking' })).toBeEnabled();
    await expect(page).toHaveURL(/#\/book\?/);
  });

  test('AC-ADB-05 highlights the conflicting row in the panel', async ({ page }) => {
    await page.goto(`/${ATLAS}`);
    const conflict = page.locator('.panel-row.is-conflict');
    await expect(conflict).toHaveCount(1);
    await expect(conflict).toContainText('11:00–12:30');
    await expect(conflict).toContainText('Sprint review');
  });

  test('AC-ADB-06 clears the conflict when the time changes', async ({ page }) => {
    await page.goto(`/${ATLAS}`);
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByLabel('Start').fill('13:00');
    await page.getByLabel('End').fill('14:00');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByLabel('Start')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('End')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.panel-row.is-conflict')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Confirm booking' })).toBeEnabled();
  });

  test('AC-ADB-07 shows the server conflict the same way', async ({ page, request }) => {
    await page.goto('/#/book?room=5&date=2026-12-09&start=16:00');
    await page.getByLabel('Meeting title').fill('Second in line');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    const res = await request.post('/api/bookings', {
      data: {
        room_id: 5, title: 'Taken first', date: '2026-12-09', start_time: '16:00', end_time: '17:00', attendees: 2,
      },
    });
    expect(res.status()).toBe(201);
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(page.getByRole('alert')).toContainText('Taken first');
    await expect(page.getByLabel('Start')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
    await expect(page.locator('.panel-row.is-conflict')).toContainText('Taken first');
  });

  test('AC-CTRD-01 panel shows the room and its bookings', async ({ page }) => {
    await page.goto('/#/book?room=1&date=2026-12-01&start=13:00');
    const panel = page.locator('.room-panel');
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Atlas');
    await expect(panel).toContainText('Floor 2 · 8 people · TV screen, Whiteboard');
    await expect(panel.getByRole('heading', { level: 3 })).toHaveText('Today in Atlas');
    const rows = panel.locator('.panel-row:not(.panel-free)');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toHaveText('9:00–9:30Standup');
    await expect(rows.nth(1)).toHaveText('10:00–11:00Design crit');
    await expect(rows.nth(2)).toHaveText('11:00–12:30Sprint review');
  });

  test('AC-CTRD-02 panel updates on room and date change', async ({ page }) => {
    await page.goto('/#/book?room=1&date=2026-12-01&start=13:00');
    const panel = page.locator('.room-panel');
    await expect(panel).toContainText('Sprint review');
    await page.getByLabel('Room').selectOption({ label: 'Summit · 12 people' });
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Summit');
    await expect(panel).toContainText('All-hands prep');
    await expect(panel).not.toContainText('Sprint review');
    await page.getByLabel('Date').fill('2026-12-02');
    await expect(panel.getByRole('heading', { level: 3 })).toHaveText('Wednesday 2 Dec in Summit');
    await expect(panel).toContainText('Client call');
    await expect(panel).not.toContainText('All-hands prep');
  });

  test('AC-CTRD-03 panel shows an empty day', async ({ page }) => {
    await page.goto('/#/book?room=5&date=2026-12-08&start=10:00');
    const panel = page.locator('.room-panel');
    await expect(panel).toContainText('No bookings — free 8:00–18:00');
    await expect(panel.locator('.panel-row:not(.panel-free)')).toHaveCount(0);
  });

  test('AC-CTRD-04 panel ends with the free span until closing', async ({ page }) => {
    await page.goto('/#/book?room=1&date=2026-12-01&start=13:00');
    const last = page.locator('.room-panel .panel-row').last();
    await expect(last).toHaveText('12:30–18:00Free');
  });
});

import { expect, test } from '@playwright/test';

test.describe('Rooms screen', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card')).toHaveCount(6);
  });

  const card = (page: import('@playwright/test').Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });

  test('AC-BRAAG-01 title and subtitle with date and free count', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
    await expect(page.getByText('Tuesday, Dec 1 · 3 of 6 rooms free right now')).toBeVisible();
  });

  test('AC-BRAAG-02 one card per room with floor and capacity', async ({ page }) => {
    await expect(page.locator('.room-card')).toHaveCount(6);
    await expect(card(page, 'Harbor')).toContainText('Floor 2 · 4 people');
  });

  test('AC-BRAAG-03 Harbor is free until 13:00 and Atlas busy until 12:30', async ({ page }) => {
    const harbor = card(page, 'Harbor').locator('.status-pill');
    await expect(harbor).toHaveText('Free until 13:00');
    await expect(harbor).toHaveClass(/is-free/);
    const atlas = card(page, 'Atlas').locator('.status-pill');
    await expect(atlas).toHaveText('Busy until 12:30');
    await expect(atlas).toHaveClass(/is-busy/);
  });

  test('AC-BRAAG-04 room with nothing booked', async ({ page }) => {
    await expect(card(page, 'Orchard')).toContainText('Free until end of day');
    await expect(card(page, 'Orchard')).toContainText('Next: Nothing booked');
  });

  test('AC-BRAAG-05 equipment tags', async ({ page }) => {
    await expect(card(page, 'Lighthouse').locator('.room-tags li')).toHaveText(['Video call', 'Projector', 'Catering']);
  });

  test('AC-BRAAG-06 next booking line', async ({ page }) => {
    await expect(card(page, 'Harbor')).toContainText('Next: Interview, 13:00');
  });

  test('AC-BRAAG-07 Book link opens the booking form for the room', async ({ page }) => {
    await card(page, 'Harbor').getByRole('link', { name: 'Book Harbor' }).click();
    await expect(page).toHaveURL(/#\/book\?room=2$/);
  });

  test('AC-BRAAG-10 busy room shows the next booking after the current block', async ({ page }) => {
    await expect(card(page, 'Cove')).toContainText('Busy until 10:45');
    await expect(card(page, 'Cove')).toContainText('Next: Phone screen, 15:00');
  });

  test('AC-FR-05 Free now only hides busy rooms', async ({ page }) => {
    await page.getByLabel('Free now only').check();
    await expect(page.locator('.room-card h2')).toHaveText(['Harbor', 'Summit', 'Orchard']);
  });

  test('AC-FR-07 empty state when nothing matches', async ({ page }) => {
    await page.getByLabel('Search').fill('zzz');
    await expect(page.locator('.room-card')).toHaveCount(0);
    await expect(page.getByText('No rooms match your filters')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();
  });

  test('AC-FR-08 Clear filters restores all rooms', async ({ page }) => {
    await page.getByLabel('Search').fill('zzz');
    await page.getByLabel('Capacity').selectOption('12');
    await page.getByLabel('Free now only').check();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByLabel('Search')).toHaveValue('');
    await expect(page.getByLabel('Capacity')).toHaveValue('0');
    await expect(page.getByLabel('Free now only')).not.toBeChecked();
    await expect(page.locator('.room-card')).toHaveCount(6);
  });

  test('AC-FR-09 subtitle count ignores filters', async ({ page }) => {
    await page.getByLabel('Free now only').check();
    await page.getByLabel('Capacity').selectOption('12');
    await expect(page.getByText('Tuesday, Dec 1 · 3 of 6 rooms free right now')).toBeVisible();
  });
});

test.describe('Rooms screen at 390px', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('AC-BRAAG-08 single column without horizontal scroll at 390px', async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card')).toHaveCount(6);
    await expect(page.getByLabel('Search')).toBeVisible();
    await expect(page.getByLabel('Capacity')).toBeVisible();
    await expect(page.getByLabel('Free now only')).toBeVisible();
    const lefts = await page.locator('.room-card').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe('Rooms load failure', () => {
  test('AC-BRAAG-09 load failure shows an error', async ({ page }) => {
    await page.route('**/api/rooms/status', (route) => route.fulfill({ status: 500, json: { error: 'boom' } }));
    await page.goto('/#/rooms');
    await expect(page.getByRole('alert')).toHaveText('Could not load rooms. Try again later.');
    await expect(page.locator('.room-card')).toHaveCount(0);
  });
});

test.describe('Rooms strip and grid', () => {
  const card = (page: import('@playwright/test').Page, name: string) =>
    page.locator('.room-card').filter({ has: page.getByRole('heading', { name, exact: true }) });
  const open = async (page: import('@playwright/test').Page, width: number) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/rooms');
    await expect(page.locator('.room-card')).toHaveCount(6);
  };

  test('AC-RDS-01 each card shows a Today strip with its bookings', async ({ page }) => {
    await open(page, 1440);
    await expect(page.locator('.room-strip')).toHaveCount(6);
    await expect(card(page, 'Atlas').locator('.room-strip-scale span')).toHaveText(['Today', '8:00', '13:00', '18:00']);
    await expect(card(page, 'Atlas').locator('.room-strip-seg')).toHaveCount(3);
    await expect(card(page, 'Lighthouse').locator('.room-strip-seg')).toHaveCount(3);
    await expect(card(page, 'Orchard').locator('.room-strip-seg')).toHaveCount(0);
  });

  test('AC-RDS-02 my bookings use the primary colour', async ({ page }) => {
    await open(page, 1440);
    await expect(card(page, 'Atlas').locator('.room-strip-seg.is-mine')).toHaveCount(1);
    await expect(card(page, 'Atlas').locator('.room-strip-seg.is-mine')).toHaveCSS('left', /.+/);
    const left = await card(page, 'Atlas').locator('.room-strip-seg.is-mine').evaluate((e) => (e as HTMLElement).style.left);
    expect(left).toBe('20%');
  });

  test('AC-RDS-03 now marker at 10:40', async ({ page }) => {
    await open(page, 1440);
    const left = await card(page, 'Atlas').locator('.room-strip-now').evaluate((e) => parseFloat((e as HTMLElement).style.left));
    expect(left).toBeCloseTo(26.7, 1);
  });

  test('AC-RDS-04 Atlas strip label', async ({ page }) => {
    await open(page, 1440);
    await expect(card(page, 'Atlas').locator('.room-strip')).toHaveAttribute('aria-label', 'Today: Busy 09:00–09:30, 10:00–12:30');
  });

  test('AC-RDS-05 Orchard is free all day', async ({ page }) => {
    await open(page, 1440);
    await expect(card(page, 'Orchard').locator('.room-strip')).toHaveAttribute('aria-label', 'Today: Free all day');
  });

  test('AC-RDS-06 cards render without strips when bookings fail', async ({ page }) => {
    await page.route('**/api/bookings*', (route) => route.fulfill({ status: 500, body: '{}' }));
    await open(page, 1440);
    await expect(page.locator('.room-strip')).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(card(page, 'Atlas').locator('.status-pill')).toHaveText('Busy until 12:30');
  });

  test('AC-RDS-08 Lighthouse strip label', async ({ page }) => {
    await open(page, 1440);
    await expect(card(page, 'Lighthouse').locator('.room-strip')).toHaveAttribute('aria-label', 'Today: Busy 08:00–13:00, 15:00–17:00');
  });

  const columns = (page: import('@playwright/test').Page) =>
    page.locator('.rooms-grid').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
  const noSideways = (page: import('@playwright/test').Page) =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  test('AC-RGL-01 three columns at 1440', async ({ page }) => {
    await open(page, 1440);
    expect(await columns(page)).toBe(3);
    const tops = await page.locator('.room-card').evaluateAll((c) => c.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(2);
  });

  test('AC-RGL-02 two columns at 1024', async ({ page }) => {
    await open(page, 1024);
    expect(await columns(page)).toBe(2);
  });

  test('AC-RGL-03 one column at 390 and no sideways scroll', async ({ page }) => {
    for (const w of [1440, 1024, 390]) {
      await open(page, w);
      expect(await noSideways(page)).toBe(true);
    }
    expect(await columns(page)).toBe(1);
  });

  test('AC-RGL-04 floor line is one line high', async ({ page }) => {
    for (const w of [1440, 390]) {
      await open(page, w);
      const heights = await page.locator('.room-meta').evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect().height < parseFloat(getComputedStyle(e).fontSize) * 1.8),
      );
      expect(heights.every(Boolean)).toBe(true);
    }
  });

  test('AC-RGL-05 phone cards keep tags and Book', async ({ page }) => {
    await open(page, 390);
    await expect(page.locator('.room-tags')).toHaveCount(6);
    await expect(page.locator('.room-tags').first()).toBeVisible();
    await expect(page.locator('.room-book')).toHaveCount(6);
    await expect(page.locator('.room-book').first()).toBeVisible();
  });

  test('AC-RGL-06 phone filters layout', async ({ page }) => {
    await open(page, 390);
    const box = (l: string) => page.locator(l).first().boundingBox();
    const f = await page.locator('.rooms-filters').boundingBox();
    const s = await page.getByLabel('Search').boundingBox();
    const c = await page.getByLabel('Capacity').boundingBox();
    const k = await page.locator('.rooms-filters .check').boundingBox();
    void box;
    expect(Math.abs(s!.width - f!.width)).toBeLessThan(2);
    expect(c!.y).toBeGreaterThan(s!.y + s!.height - 1);
    expect(Math.abs(c!.y - k!.y)).toBeLessThan(40);
    expect(k!.x).toBeGreaterThan(c!.x);
  });
});

import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

// Other specs (book.spec.ts) add user-1 bookings after the seed range (2026-12-01..04) to the shared e2e db;
// remove them before each test (book.spec.ts may run in a parallel worker) so this spec sees exactly the seed.
test.beforeEach(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL });
  const res = await api.get('/api/me/bookings?scope=upcoming');
  const list = (await res.json()) as { id: number; date: string }[];
  for (const b of list.filter((x) => x.date > '2026-12-04')) {
    await api.delete(`/api/bookings/${b.id}`);
  }
  await api.dispose();
});

const PHONE ='Cancel booking: Phone screen, Fri 4 Dec, 15:00';

test('AC-RMUAPB-01 seeded upcoming list', async ({ page }) => {
  await page.goto('/#/my-bookings');
  await expect(page.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
  await expect(page.getByText('6 upcoming')).toBeVisible();
  const rows = page.locator('.mb-row');
  await expect(rows).toHaveCount(6);
  await expect(rows.first()).toContainText('Design crit');
  await expect(rows.first()).toContainText('Dec');
  await expect(rows.last()).toContainText('Phone screen');
  await expect(rows.last()).toContainText('4');
});

test('AC-RMUAPB-07 tabs are a tablist', async ({ page }) => {
  await page.goto('/#/my-bookings');
  const tablist = page.getByRole('tablist', { name: 'Show' });
  await expect(tablist.getByRole('tab')).toHaveText(['Upcoming', 'Past']);
  await expect(tablist.locator('[aria-selected="true"]')).toHaveCount(1);
  await expect(page.getByRole('tab', { name: 'Upcoming' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Upcoming' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Past' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Past' })).toBeFocused();
});

test('AC-RMUAPB-08 selected tab is kept in the URL', async ({ page }) => {
  await page.goto('/#/my-bookings');
  await page.getByRole('tab', { name: 'Past' }).click();
  await expect(page).toHaveURL(/#\/my-bookings\?tab=past$/);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Past' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Upcoming' }).click();
  await expect(page).toHaveURL(/#\/my-bookings$/);
});

test('AC-RMUAPB-11 empty past tab', async ({ page }) => {
  await page.goto('/#/my-bookings?tab=past');
  await expect(page.getByText('No past bookings.')).toBeVisible();
  await expect(page.getByText('6 upcoming')).toBeVisible();
});

test.describe('390px layout', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('has no horizontal scroll and keeps the controls visible', async ({ page }) => {
    await page.goto('/#/my-bookings');
    await expect(page.locator('.mb-row')).toHaveCount(6);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    await expect(page.getByRole('tab', { name: 'Past' })).toBeVisible();
    await expect(page.getByRole('button', { name: PHONE })).toBeVisible();
  });
});

for (const width of [1440, 390]) {
  test(`AC-MBS-01 first booking sits at most 24px below the tabs at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#/my-bookings');
    const first = page.locator('.mb-list > li').first();
    await expect(first).toBeVisible();
    const tabs = (await page.locator('.mb-tabs').boundingBox())!;
    const item = (await first.boundingBox())!;
    expect(Math.round(item.y - (tabs.y + tabs.height))).toBeLessThanOrEqual(24);
  });
}

// AC-MBS-02
test('AC-STBCB-01 banner appears with ?booked=', async ({ page, request }) => {
  const upcoming = await (await request.get('/api/me/bookings?scope=upcoming')).json();
  const id = upcoming[0].id;
  expect(upcoming[0].title).toBe('Design crit');
  await page.goto(`/#/my-bookings?booked=${id}`);
  await expect(page.getByRole('status')).toHaveText(/Booked: Design crit in Atlas, today 10:00–11:00/);
});

test('AC-STBCB-02 banner can be dismissed', async ({ page, request }) => {
  const upcoming = await (await request.get('/api/me/bookings?scope=upcoming')).json();
  const id = upcoming[0].id;
  await page.goto(`/#/my-bookings?booked=${id}`);
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  expect(page.url()).not.toContain('booked');
});

test('AC-STBCB-04 unknown booked id shows no banner', async ({ page }) => {
  await page.goto('/#/my-bookings?booked=99999');
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page.locator('.mb-row')).toHaveCount(6);
});

test('AC-CAUB-01 keep booking leaves the list unchanged', async ({ page }) => {
  await page.goto('/#/my-bookings');
  await page.getByRole('button', { name: PHONE }).click();
  // Count after the list has loaded: a parallel book.spec booking may add rows, so compare against this baseline.
  const before = await page.locator('.mb-row').count();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Phone screen');
  await expect(dialog.getByRole('heading', { name: 'Cancel this booking?' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep booking' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.mb-row')).toHaveCount(before);
  await expect(page.getByText(`${before} upcoming`)).toBeVisible();
});

test('AC-CAUB-02 cancel removes the row and the count drops', async ({ page }) => {
  await page.goto('/#/my-bookings');
  // A parallel book.spec may add a booking after beforeEach ran, so count relative to the loaded list.
  await expect(page.getByRole('button', { name: PHONE })).toBeVisible();
  const before = await page.locator('.mb-row').count();
  await page.getByRole('button', { name: PHONE }).click();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(page.getByRole('button', { name: PHONE })).toHaveCount(0);
  await expect(page.locator('.mb-row')).toHaveCount(before - 1);
  await expect(page.getByText(`${before - 1} upcoming`)).toBeVisible();
});

// AC-MBS-03
test('AC-CAUB-08 failed cancel shows an error and reloads', async ({ page }) => {
  await page.route('**/api/bookings/*', (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'This booking has already ended' }) })
      : route.continue());
  // The first list load passes through; the reload after the failure returns one row fewer.
  let upcomingLoads = 0;
  await page.route('**/api/me/bookings?scope=upcoming', async (route) => {
    upcomingLoads += 1;
    if (upcomingLoads === 1) return route.continue();
    const res = await route.fetch();
    const rows = (await res.json()) as unknown[];
    return route.fulfill({ response: res, json: rows.slice(1) });
  });
  await page.goto('/#/my-bookings');
  await expect(page.locator('.mb-row').first()).toBeVisible();
  const before = await page.locator('.mb-row').count();
  await page.locator('.mb-cancel').first().click();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('alert')).toHaveText('This booking has already ended');
  await expect(page.locator('.mb-row')).toHaveCount(before - 1);
  await expect(page.getByText(`${before - 1} upcoming`)).toBeVisible();
});

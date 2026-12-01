import { expect, test, type Locator, type Page } from '@playwright/test';

// Phone layout checks. Read-only: no booking is created or cancelled. Server clock: APP_NOW=2026-12-01T10:40.
const SCHEDULE = '/#/schedule?date=2026-12-01';
const BOOK = '/#/book?room=1&date=2026-12-01&start=13:00';
const MINE = '/#/my-bookings';

async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function tapTargets(page: Page) {
  const small = await page.evaluate(() => {
    const els = document.querySelectorAll<HTMLElement>(
      'main#page a, main#page button, main#page input, main#page select, main#page [role=tab]',
    );
    return Array.from(els)
      .filter((el) => el.checkVisibility())
      .map((el) => ({ el: el.outerHTML.slice(0, 80), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 44);
  });
  expect(small).toEqual([]);
}

async function textSizes(page: Page) {
  const r = await page.evaluate(() => {
    const body = parseFloat(getComputedStyle(document.body).fontSize);
    const tiny: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('main#page *')) {
      if (!el.checkVisibility()) continue;
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '');
      if (own && parseFloat(getComputedStyle(el).fontSize) < 12) tiny.push(el.outerHTML.slice(0, 80));
    }
    return { body, tiny };
  });
  expect(r.body).toBeGreaterThanOrEqual(15);
  expect(r.tiny).toEqual([]);
}

async function bottomSpace(page: Page) {
  const space = await page.evaluate(() => {
    const p = document.querySelector('main#page')!;
    let max = 0;
    for (const el of p.querySelectorAll<HTMLElement>('*')) {
      if (el.checkVisibility()) max = Math.max(max, el.getBoundingClientRect().bottom);
    }
    return p.getBoundingClientRect().bottom - max;
  });
  expect(space).toBeGreaterThanOrEqual(80);
}

const innerWidth = (l: Locator) =>
  l.evaluate((el) => {
    const s = getComputedStyle(el);
    return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  });

async function box(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('missing bounding box');
  return b;
}

const near = (a: number, b: number, d = 1) => expect(Math.abs(a - b)).toBeLessThanOrEqual(d);

test.describe('phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('AC-UTSOAP-01 schedule has no sideways page scroll at 390 and 360', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-row')).toHaveCount(6);
    await noSidewaysScroll(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await noSidewaysScroll(page);
  });

  test('AC-UTSOAP-02 schedule tap targets are at least 44px', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-row')).toHaveCount(6);
    await tapTargets(page);
  });

  test('AC-UTSOAP-03 schedule ends with 80px of space', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-row')).toHaveCount(6);
    await bottomSpace(page);
  });

  test('AC-UTSOAP-04 room column is 112px at 390', async ({ page }) => {
    await page.goto(SCHEDULE);
    near((await box(page.locator('.schedule-room').first())).width, 112);
  });

  test('AC-UTSOAP-05 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await page.goto(SCHEDULE);
    await page.locator('.schedule-hour', { hasText: '16:00' }).scrollIntoViewIfNeeded();
    const name = page.locator('.schedule-room-name', { hasText: 'Atlas' });
    await expect(name).toBeInViewport();
    const n = await box(name);
    const b = await box(page.locator('.schedule-box'));
    expect(n.x).toBeGreaterThanOrEqual(b.x);
    const inRoom = await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x, y)?.closest('.schedule-room'),
      [n.x + n.width / 2, n.y + n.height / 2],
    );
    expect(inRoom).toBe(true);
  });

  test('AC-UTSOAP-07 timeline opens at 8:00', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-row')).toHaveCount(6);
    expect(await page.locator('.schedule-box').evaluate((e) => e.scrollLeft)).toBe(0);
    const hour = page.locator('.schedule-hour', { hasText: /^8:00$/ });
    await expect(hour).toBeInViewport();
    const h = await box(hour);
    const r = await box(page.locator('.schedule-room').first());
    expect(h.x).toBeGreaterThanOrEqual(r.x + r.width - 1);
  });

  test('AC-UTSOAP-09 schedule text sizes', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-row')).toHaveCount(6);
    await textSizes(page);
  });

  test('AC-BAROAP-01 book has no sideways page scroll at 390 and 360', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await noSidewaysScroll(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await noSidewaysScroll(page);
  });

  test('AC-BAROAP-02 book tap targets are at least 44px', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await tapTargets(page);
  });

  test('AC-BAROAP-03 book ends with 80px of space', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await bottomSpace(page);
  });

  test('AC-BAROAP-04 every field spans the form', async ({ page }) => {
    await page.goto(BOOK);
    const w = await innerWidth(page.locator('.book-form'));
    for (const id of ['title', 'room_id', 'date', 'start_time', 'end_time', 'attendees', 'notes']) {
      near((await box(page.locator(`#${id}`))).width, w);
    }
  });

  test('AC-BAROAP-05 Cancel and Confirm span the form in order', async ({ page }) => {
    await page.goto(BOOK);
    const w = await innerWidth(page.locator('.book-form'));
    const cancel = page.locator('.book-form .form-actions a', { hasText: 'Cancel' });
    const confirm = page.getByRole('button', { name: 'Confirm booking' });
    near((await box(cancel)).width, w);
    near((await box(confirm)).width, w);
    const order = await page
      .locator('.form-actions')
      .evaluate((e) => Array.from(e.children).map((c) => c.textContent?.trim()));
    expect(order).toEqual(['Cancel', 'Confirm booking']);
  });

  test('AC-BAROAP-06 empty title error shows under the title', async ({ page }) => {
    await page.goto(BOOK);
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const err = page.locator('#title-error');
    await expect(err).toBeVisible();
    await expect(err).not.toBeEmpty();
    expect((await box(err)).y).toBeGreaterThanOrEqual((await box(page.locator('#title'))).y + (await box(page.locator('#title'))).height - 1);
  });

  test('AC-BAROAP-08 book text sizes', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await textSizes(page);
  });

  test('AC-BAROAP-09 labels sit above their fields', async ({ page }) => {
    await page.goto(BOOK);
    for (const id of ['title', 'room_id', 'date', 'start_time', 'end_time', 'attendees', 'notes']) {
      const field = page.locator('.field', { has: page.locator(`#${id}`) });
      const label = await box(field.locator('label'));
      const input = await box(page.locator(`#${id}`));
      // the label wraps the control, so compare the text line with the control
      const textBottom = await field.locator('label').evaluate((l) => {
        const r = document.createRange();
        const t = Array.from(l.childNodes).find((n) => n.nodeType === 3 && n.textContent?.trim());
        if (!t) return 0;
        r.selectNode(t);
        return r.getBoundingClientRect().bottom;
      });
      expect(textBottom).toBeLessThanOrEqual(input.y + 1);
      expect(label.y).toBeLessThanOrEqual(input.y);
    }
  });

  test('AC-MMBOAP-01 my bookings has no sideways page scroll at 390 and 360', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    await noSidewaysScroll(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await noSidewaysScroll(page);
  });

  test('AC-MMBOAP-02 my bookings tap targets are at least 44px', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    await tapTargets(page);
  });

  test('AC-MMBOAP-03 my bookings ends with 80px of space', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    await bottomSpace(page);
  });

  test('AC-MMBOAP-04 tabs are equal and fill the row', async ({ page }) => {
    await page.goto(MINE);
    const tabs = page.locator('[role=tab]');
    const a = await box(tabs.nth(0));
    const b = await box(tabs.nth(1));
    near(a.width, b.width);
    const group = page.locator('.mb-tabs');
    const gap = await group.evaluate((e) => parseFloat(getComputedStyle(e).columnGap) || 0);
    near(a.width + b.width + gap, await innerWidth(group));
    near((await box(group)).width, (await box(page.locator('.mb-header'))).width);
  });

  test('AC-MMBOAP-05 cards span the list', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    const list = (await box(page.locator('.mb-list'))).width;
    const rows = page.locator('.mb-row');
    for (let i = 0; i < (await rows.count()); i++) near((await box(rows.nth(i))).width, list);
  });

  test('AC-MMBOAP-06 Cancel is last and spans the card', async ({ page }) => {
    await page.goto(MINE);
    const row = page.locator('.mb-row', { has: page.locator('.mb-cancel') }).first();
    await expect(row).toBeVisible();
    const last = await row.evaluate((r) => r.lastElementChild?.classList.contains('mb-cancel'));
    expect(last).toBe(true);
    const cancel = await box(row.locator('.mb-cancel'));
    near(cancel.width, await innerWidth(row));
    const bottoms = await row.evaluate((r) =>
      Array.from(r.children)
        .filter((c) => !c.classList.contains('mb-cancel'))
        .map((c) => c.getBoundingClientRect().bottom),
    );
    for (const bt of bottoms) expect(cancel.y).toBeGreaterThanOrEqual(bt - 0.5);
  });

  test('AC-MMBOAP-08 my bookings text sizes', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    await textSizes(page);
  });
});

test.describe('small phone 360x740', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-UTSOAP-06 day navigation fits one row on Dec 2 at 360', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-02');
    const date = page.locator('.schedule-date');
    await expect(date).toHaveText('Wednesday, Dec 2');
    const kids = await page.locator('.schedule-nav').evaluate((n) =>
      Array.from(n.children).map((c) => {
        const r = c.getBoundingClientRect();
        return { cy: r.top + r.height / 2, right: r.right };
      }),
    );
    expect(kids).toHaveLength(4);
    for (const k of kids) {
      expect(Math.abs(k.cy - kids[0].cy)).toBeLessThanOrEqual(2);
      expect(k.right).toBeLessThanOrEqual(360);
    }
    expect(await date.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  });
});

test.describe('tablet 768x900', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-UTSOAP-08 room column stays 180px at 768', async ({ page }) => {
    await page.goto(SCHEDULE);
    near((await box(page.locator('.schedule-room').first())).width, 180);
  });

  test('AC-BAROAP-07 form grid unchanged at 768', async ({ page }) => {
    await page.goto(BOOK);
    const room = await box(page.locator('#room_id'));
    const date = await box(page.locator('#date'));
    const start = await box(page.locator('#start_time'));
    const end = await box(page.locator('#end_time'));
    near(room.y, date.y);
    near(start.y, end.y);
    expect(date.x).toBeGreaterThan(room.x + room.width);
  });

  test('AC-MMBOAP-07 tabs keep natural width at 768', async ({ page }) => {
    await page.goto(MINE);
    const header = (await box(page.locator('.mb-header'))).width;
    expect((await box(page.locator('[role=tab]').first())).width).toBeLessThan(header / 2);
    expect((await box(page.locator('.mb-tabs'))).width).toBeLessThan(header);
  });
});

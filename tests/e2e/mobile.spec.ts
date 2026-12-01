import { expect, test, type Page } from '@playwright/test';

// Read-only phone checks. APP_NOW=2026-12-01T10:40 comes from playwright.config.ts.
const SCHEDULE = '/#/schedule?date=2026-12-01';
const BOOK = '/#/book?room=5&date=2026-12-10&start=09:00';
const MINE = '/#/my-bookings';

const PHONE = { width: 390, height: 844 };
const SMALL = { width: 360, height: 740 };
const TABLET = { width: 768, height: 900 };

async function noSideScroll(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

async function tapTargets(page: Page) {
  const heights = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#page a, #page button, #page select, #page input, #page textarea, #page [role=tab]')]
      .filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
      .map((e) => ({ name: `${e.tagName}.${e.className}#${e.id}`, h: e.getBoundingClientRect().height })),
  );
  expect(heights.length).toBeGreaterThan(0);
  for (const t of heights) expect(t.h, t.name).toBeGreaterThanOrEqual(44);
}

async function bottomSpace(page: Page) {
  const space = await page.evaluate(() => {
    let bottom = 0;
    for (const e of document.querySelectorAll<HTMLElement>('#page *')) {
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      bottom = Math.max(bottom, r.bottom + window.scrollY);
    }
    return document.documentElement.scrollHeight - bottom;
  });
  // scrollHeight is rounded, element bottoms are fractional
  expect(Math.round(space)).toBeGreaterThanOrEqual(80);
}

async function minFont(page: Page) {
  const r = await page.evaluate(() => {
    const small: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>('#page *')) {
      if (e.offsetParent === null) continue;
      const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
      if (!hasText) continue;
      const size = parseFloat(getComputedStyle(e).fontSize);
      if (size < 12) small.push(`${e.className}:${size}`);
    }
    return { body: parseFloat(getComputedStyle(document.body).fontSize), small };
  });
  expect(r.body).toBeGreaterThanOrEqual(15);
  expect(r.small).toEqual([]);
}

async function open(page: Page, url: string, size = PHONE) {
  await page.setViewportSize(size);
  await page.goto(url);
}

const widthOf = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!.width;

test.describe('schedule on a phone', () => {
  test('AC-UTSOAP-01 schedule has no sideways page scroll at 390 and 360', async ({ page }) => {
    for (const size of [PHONE, SMALL]) {
      await open(page, SCHEDULE, size);
      await expect(page.locator('.schedule-row')).toHaveCount(6);
      await noSideScroll(page);
    }
  });

  test('AC-UTSOAP-02 schedule tap targets are at least 44px', async ({ page }) => {
    await open(page, SCHEDULE);
    await expect(page.locator('.schedule-row').first()).toBeVisible();
    await tapTargets(page);
  });

  test('AC-UTSOAP-03 schedule ends with 80px of space', async ({ page }) => {
    await open(page, SCHEDULE);
    await expect(page.locator('.schedule-row').first()).toBeVisible();
    await bottomSpace(page);
  });

  test('AC-UTSOAP-04 room column is 112px at 390', async ({ page }) => {
    await open(page, SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    expect(await widthOf(page, '.schedule-room')).toBeCloseTo(112, 0);
    expect(await widthOf(page, '.schedule-head-room')).toBeCloseTo(112, 0);
  });

  test('AC-UTSOAP-05 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await open(page, SCHEDULE);
    await expect(page.locator('.schedule-row').first()).toBeVisible();
    await page.evaluate(() => {
      const box = document.querySelector<HTMLElement>('.schedule-box')!;
      const hour = [...document.querySelectorAll<HTMLElement>('.schedule-hour')].find((h) => h.textContent === '16:00')!;
      box.scrollLeft += hour.getBoundingClientRect().left - box.getBoundingClientRect().left - 112;
    });
    const name = page.locator('.schedule-room-name', { hasText: 'Atlas' });
    const b = (await name.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    const topmost = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('.schedule-room') !== null,
      { x: b.x + 4, y: b.y + b.height / 2 },
    );
    expect(topmost).toBe(true);
  });

  test('AC-UTSOAP-06 day navigation is one row at 360 on Dec 2', async ({ page }) => {
    await open(page, '/#/schedule?date=2026-12-02', SMALL);
    const date = page.locator('.schedule-date');
    await expect(date).toHaveText('Wednesday, Dec 2');
    const nav = page.locator('.schedule-nav');
    const boxes = [];
    for (const l of [nav.locator('.btn').first(), nav.locator('.btn').nth(1), nav.locator('.btn').nth(2), date]) {
      boxes.push((await l.boundingBox())!);
    }
    const top = boxes[0].y;
    for (const b of boxes) expect(Math.abs(b.y + b.height / 2 - (top + boxes[0].height / 2))).toBeLessThan(10);
    const sw = await date.evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
    expect(sw).toBe(true);
    expect(boxes[3].x + boxes[3].width).toBeLessThanOrEqual(360);
    await noSideScroll(page);
  });

  test('AC-UTSOAP-07 schedule desktop layout unchanged at 768', async ({ page }) => {
    await open(page, SCHEDULE, TABLET);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    expect(await widthOf(page, '.schedule-room')).toBeCloseTo(180, 0);
    expect(await page.locator('.schedule-room').first().evaluate((e) => getComputedStyle(e).position)).not.toBe('sticky');
  });

  test('AC-UTSOAP-08 timeline opens at 08:00 on a phone', async ({ page }) => {
    await open(page, SCHEDULE);
    await expect(page.locator('.schedule-hour').first()).toBeVisible();
    const left = await page.evaluate(() => {
      const box = document.querySelector<HTMLElement>('.schedule-box')!;
      const h = document.querySelector<HTMLElement>('.schedule-hour')!;
      return { scroll: box.scrollLeft, gap: h.getBoundingClientRect().left - box.getBoundingClientRect().left };
    });
    expect(left.scroll).toBe(0);
    expect(Math.abs(left.gap - 112)).toBeLessThanOrEqual(2); // 1px box border
    await expect(page.locator('.schedule-hour').first()).toHaveText('8:00');
  });

  test('AC-UTSOAP-09 schedule text sizes on a phone', async ({ page }) => {
    await open(page, SCHEDULE);
    await expect(page.locator('.schedule-row').first()).toBeVisible();
    await minFont(page);
  });
});

test.describe('book a room on a phone', () => {
  test('AC-BAROAP-01 book has no sideways page scroll at 390 and 360', async ({ page }) => {
    for (const size of [PHONE, SMALL]) {
      await open(page, BOOK, size);
      await expect(page.locator('#title')).toBeVisible();
      await noSideScroll(page);
    }
  });

  test('AC-BAROAP-02 book tap targets are at least 44px', async ({ page }) => {
    await open(page, BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await tapTargets(page);
  });

  test('AC-BAROAP-03 book ends with 80px of space', async ({ page }) => {
    await open(page, BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await bottomSpace(page);
  });

  test('AC-BAROAP-04 every field fills the form width', async ({ page }) => {
    await open(page, BOOK);
    await expect(page.locator('#title')).toBeVisible();
    const form = (await page.locator('.book-form').boundingBox())!;
    const pad = await page.locator('.book-form').evaluate((e) => {
      const s = getComputedStyle(e);
      return parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth);
    });
    const inner = form.width - pad;
    let prevBottom = 0;
    for (const id of ['title', 'room_id', 'date', 'start_time', 'end_time', 'attendees', 'notes']) {
      const f = (await page.locator(`#${id}`).boundingBox())!;
      const label = (await page.locator(`label:has(#${id})`).boundingBox())!;
      expect(Math.abs(f.width - inner), id).toBeLessThanOrEqual(1);
      expect(f.y, id).toBeGreaterThanOrEqual(prevBottom - 1);
      prevBottom = f.y + f.height;
      expect(label.y, id).toBeLessThanOrEqual(f.y);
    }
  });

  test('AC-BAROAP-05 Cancel and Confirm booking fill the form width in order', async ({ page }) => {
    await open(page, BOOK);
    const cancel = page.locator('.form-actions a', { hasText: 'Cancel' });
    const confirm = page.locator('#confirm');
    const form = (await page.locator('.book-form').boundingBox())!;
    const pad = await page.locator('.book-form').evaluate((e) => {
      const s = getComputedStyle(e);
      return parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth);
    });
    const c = (await cancel.boundingBox())!;
    const k = (await confirm.boundingBox())!;
    expect(c.y).toBeLessThan(k.y);
    expect(Math.abs(c.width - (form.width - pad))).toBeLessThanOrEqual(1);
    expect(Math.abs(k.width - (form.width - pad))).toBeLessThanOrEqual(1);
    await cancel.focus();
    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
  });

  test('AC-BAROAP-06 empty title error shows under the title field', async ({ page }) => {
    await open(page, BOOK);
    await expect(page.locator('#title')).toHaveValue('');
    await page.locator('#confirm').click();
    const err = page.locator('#title-error');
    await expect(err).toBeVisible();
    await expect(err).not.toBeEmpty();
    const t = (await page.locator('#title').boundingBox())!;
    const e = (await err.boundingBox())!;
    expect(e.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
    expect(e.y - (t.y + t.height)).toBeLessThan(40);
  });

  test('AC-BAROAP-07 book desktop grid unchanged at 768', async ({ page }) => {
    await open(page, BOOK, TABLET);
    await expect(page.locator('#title')).toBeVisible();
    const box = async (id: string) => (await page.locator(`#${id}`).boundingBox())!;
    const [room, date, start, end] = [await box('room_id'), await box('date'), await box('start_time'), await box('end_time')];
    expect(Math.abs(room.y - date.y)).toBeLessThan(4);
    expect(Math.abs(start.y - end.y)).toBeLessThan(4);
    expect(start.y).toBeGreaterThan(room.y + room.height - 1);
  });

  test('AC-BAROAP-08 book text sizes on a phone', async ({ page }) => {
    await open(page, BOOK);
    await expect(page.locator('#title')).toBeVisible();
    await minFont(page);
  });
});

test.describe('my bookings on a phone', () => {
  const ready = async (page: Page, size = PHONE) => {
    await open(page, MINE, size);
    await expect(page.locator('.mb-row').first()).toBeVisible();
  };

  test('AC-RMBOAP-01 my bookings has no sideways page scroll at 390 and 360', async ({ page }) => {
    for (const size of [PHONE, SMALL]) {
      await ready(page, size);
      await noSideScroll(page);
    }
  });

  test('AC-RMBOAP-02 my bookings tap targets are at least 44px', async ({ page }) => {
    await ready(page);
    await tapTargets(page);
  });

  test('AC-RMBOAP-03 my bookings ends with 80px of space', async ({ page }) => {
    await ready(page);
    await bottomSpace(page);
  });

  test('AC-RMBOAP-04 tabs are equal and fill the row', async ({ page }) => {
    await ready(page);
    const tabs = page.locator('.mb-tab');
    const a = (await tabs.nth(0).boundingBox())!;
    const b = (await tabs.nth(1).boundingBox())!;
    const row = (await page.locator('.mb-tabs').boundingBox())!;
    expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(a.width + b.width - row.width)).toBeLessThanOrEqual(16); // row padding and gap
  });

  test('AC-RMBOAP-05 Cancel fills the card width as its last item', async ({ page }) => {
    await ready(page);
    const card = page.locator('.mb-row:has(.mb-cancel)').first();
    await expect(card).toBeVisible();
    const c = (await card.boundingBox())!;
    const pad = await card.evaluate((e) => {
      const s = getComputedStyle(e);
      return parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth);
    });
    const cancel = (await card.locator('.mb-cancel').boundingBox())!;
    expect(Math.abs(cancel.width - (c.width - pad))).toBeLessThanOrEqual(1);
    const lastIsCancel = await card.evaluate((e) => e.lastElementChild?.classList.contains('mb-cancel'));
    expect(lastIsCancel).toBe(true);
    const others = await card.locator('.mb-info').boundingBox();
    expect(cancel.y).toBeGreaterThanOrEqual(others!.y + others!.height - 1);
  });

  test('AC-RMBOAP-06 tabs keep natural width at 768', async ({ page }) => {
    await ready(page, TABLET);
    // Natural width: each tab is its text plus side padding, and the row is the tabs plus gaps and padding.
    const m = await page.evaluate(() => {
      const row = document.querySelector<HTMLElement>('.mb-tabs')!;
      const rs = getComputedStyle(row);
      const tabs = [...row.querySelectorAll<HTMLElement>('.mb-tab')].map((t) => {
        const s = getComputedStyle(t);
        const range = document.createRange();
        range.selectNodeContents(t);
        return { width: t.getBoundingClientRect().width, text: range.getBoundingClientRect().width, pad: parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) };
      });
      return {
        row: row.getBoundingClientRect().width,
        rowPad: parseFloat(rs.paddingLeft) + parseFloat(rs.paddingRight),
        gap: parseFloat(rs.columnGap) || 0,
        tabs,
      };
    });
    for (const t of m.tabs) expect(Math.abs(t.width - (t.text + t.pad))).toBeLessThanOrEqual(1);
    const sum = m.tabs.reduce((n, t) => n + t.width, 0) + m.gap * (m.tabs.length - 1) + m.rowPad;
    expect(Math.abs(m.row - sum)).toBeLessThanOrEqual(1);
  });

  test('AC-RMBOAP-07 my bookings text sizes on a phone', async ({ page }) => {
    await ready(page);
    await minFont(page);
  });
});

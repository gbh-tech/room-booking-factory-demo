import { expect, type Locator, type Page, test } from '@playwright/test';

const SCHEDULE = '/#/schedule?date=2026-12-01';
const BOOK = '/#/book?room=5&date=2026-12-15&start=14:00';
const MINE = '/#/my-bookings';

async function noSidewaysScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(wide).toBe(false);
}

async function tapTargets(page: Page) {
  const small = await page.evaluate(() => {
    const sel = '#page a, #page button, #page input, #page select, #page textarea, #page [role=tab]';
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((el) => el.checkVisibility())
      .map((el) => ({ name: el.id || el.className || el.tagName, h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 44);
  });
  expect(small).toEqual([]);
}

async function textSizes(page: Page) {
  const r = await page.evaluate(() => {
    const body = parseFloat(getComputedStyle(document.body).fontSize);
    const tiny: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('#page *')) {
      if (!el.checkVisibility()) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '');
      if (own && parseFloat(getComputedStyle(el).fontSize) < 12) tiny.push(el.className || el.tagName);
    }
    return { body, tiny };
  });
  expect(r.body).toBeGreaterThanOrEqual(15);
  expect(r.tiny).toEqual([]);
}

async function bottomSpace(page: Page) {
  const space = await page.evaluate(() => {
    const p = document.querySelector('#page') as HTMLElement;
    let max = 0;
    for (const el of p.querySelectorAll<HTMLElement>('*')) {
      if (el.checkVisibility()) max = Math.max(max, el.getBoundingClientRect().bottom);
    }
    return p.getBoundingClientRect().bottom - max;
  });
  expect(space).toBeGreaterThanOrEqual(80);
}

async function innerWidth(loc: Locator) {
  return loc.evaluate((el) => {
    const s = getComputedStyle(el);
    return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  });
}

const width = (loc: Locator) => loc.evaluate((el) => el.getBoundingClientRect().width);

test.describe('schedule at 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
  });

  test('AC-SOAP-02 schedule tap targets are at least 44px', async ({ page }) => {
    await tapTargets(page);
  });

  test('AC-SOAP-03 schedule ends with 80px of space', async ({ page }) => {
    await bottomSpace(page);
  });

  test('AC-SOAP-04 schedule text sizes', async ({ page }) => {
    await textSizes(page);
  });

  test('AC-SOAP-05 room column is 112px at 390', async ({ page }) => {
    expect(Math.abs((await width(page.locator('.schedule-room').first())) - 112)).toBeLessThanOrEqual(1);
    expect(Math.abs((await width(page.locator('.schedule-head-room'))) - 112)).toBeLessThanOrEqual(1);
  });

  test('AC-SOAP-06 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await page.evaluate(() => {
      const box = document.querySelector('.schedule-box') as HTMLElement;
      const hour = [...document.querySelectorAll<HTMLElement>('.schedule-hour')].find(
        (h) => h.textContent?.trim() === '16:00',
      ) as HTMLElement;
      box.scrollLeft = hour.offsetLeft - 112;
    });
    const atlas = page.locator('.schedule-room', { hasText: 'Atlas' });
    const inside = await atlas.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const b = (document.querySelector('.schedule-box') as HTMLElement).getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        within: r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top && r.bottom <= b.bottom,
        onTop: !!top && el.contains(top),
      };
    });
    expect(inside.within).toBe(true);
    expect(inside.onTop).toBe(true);
  });

  test('AC-SOAP-08 timeline opens at 08:00', async ({ page }) => {
    const r = await page.evaluate(() => {
      const box = document.querySelector('.schedule-box') as HTMLElement;
      const room = document.querySelector('.schedule-head-room') as HTMLElement;
      const hour = document.querySelector('.schedule-hour') as HTMLElement;
      return {
        left: box.scrollLeft,
        text: hour.textContent?.trim(),
        hourLeft: hour.getBoundingClientRect().left,
        roomRight: room.getBoundingClientRect().right,
      };
    });
    expect(r.left).toBe(0);
    expect(r.text).toBe('8:00');
    expect(r.hourLeft).toBeGreaterThanOrEqual(r.roomRight - 1);
  });
});

test.describe('schedule at 360', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-SOAP-01 schedule has no sideways page scroll at 390 and 360', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    await noSidewaysScroll(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await noSidewaysScroll(page);
  });

  test('AC-SOAP-07 day navigation fits one row at 360 on Dec 2', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-02');
    await expect(page.locator('.schedule-date')).toHaveText('Wednesday, Dec 2');
    const r = await page.evaluate(() => {
      const kids = [...(document.querySelector('.schedule-nav') as HTMLElement).children] as HTMLElement[];
      const date = document.querySelector('.schedule-date') as HTMLElement;
      return {
        tops: kids.map((k) => { const b = k.getBoundingClientRect(); return b.top + b.height / 2; }),
        rights: kids.map((k) => k.getBoundingClientRect().right),
        inner: window.innerWidth,
        scroll: date.scrollWidth,
        client: date.clientWidth,
      };
    });
    // vertical centres: children differ in height, so equal centres mean one row
    expect(Math.max(...r.tops) - Math.min(...r.tops)).toBeLessThanOrEqual(1);
    for (const right of r.rights) expect(right).toBeLessThanOrEqual(r.inner);
    expect(r.scroll).toBeLessThanOrEqual(r.client);
  });
});

test.describe('schedule at 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-SOAP-09 schedule desktop layout unchanged at 768', async ({ page }) => {
    await page.goto(SCHEDULE);
    const head = page.locator('.schedule-head-room');
    await expect(head).toBeVisible();
    expect(Math.abs((await width(head)) - 180)).toBeLessThanOrEqual(1);
    expect(await head.evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
  });
});

test.describe('book at 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#confirm')).toBeVisible();
  });

  test('AC-BAROAP-02 book tap targets are at least 44px', async ({ page }) => {
    await tapTargets(page);
  });

  test('AC-BAROAP-03 book ends with 80px of space', async ({ page }) => {
    await bottomSpace(page);
  });

  test('AC-BAROAP-04 book text sizes', async ({ page }) => {
    await textSizes(page);
  });

  test('AC-BAROAP-05 each field fills the form at 390', async ({ page }) => {
    const inner = await innerWidth(page.locator('.book-form'));
    for (const id of ['title', 'room_id', 'date', 'start_time', 'end_time', 'attendees', 'notes']) {
      const field = page.locator(`#${id}`);
      expect(Math.abs((await width(field)) - inner), id).toBeLessThanOrEqual(1);
      const above = await field.evaluate((el) => {
        const label = el.closest('label') as HTMLElement;
        const range = document.createRange();
        range.setStart(label, 0);
        range.setEnd(label.firstChild as Node, (label.firstChild as Text).length ?? 0);
        return range.getBoundingClientRect().bottom <= el.getBoundingClientRect().top + 1;
      });
      expect(above, id).toBe(true);
    }
  });

  test('AC-BAROAP-06 Cancel and Confirm booking fill the form in order', async ({ page }) => {
    const inner = await innerWidth(page.locator('.book-form'));
    const cancel = page.locator('.form-actions a', { hasText: 'Cancel' });
    expect(Math.abs((await width(cancel)) - inner)).toBeLessThanOrEqual(1);
    expect(Math.abs((await width(page.locator('#confirm'))) - inner)).toBeLessThanOrEqual(1);
    const order = await page.evaluate(() => {
      const c = [...document.querySelectorAll('.form-actions a')].find((a) => a.textContent?.trim() === 'Cancel')!;
      const ok = document.querySelector('#confirm')!;
      return !!(c.compareDocumentPosition(ok) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order).toBe(true);
    await cancel.focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#confirm')).toBeFocused();
  });

  test('AC-BAROAP-07 empty title error shows under the title field', async ({ page }) => {
    await page.locator('#confirm').click();
    const err = page.locator('#title-error');
    await expect(err).toBeVisible();
    const r = await page.evaluate(() => {
      const t = document.querySelector('#title') as HTMLElement;
      const e = document.querySelector('#title-error') as HTMLElement;
      const tb = t.getBoundingClientRect().bottom;
      const et = e.getBoundingClientRect().top;
      const between = [...document.querySelectorAll<HTMLElement>('.field-error')].filter((x) => {
        if (x === e || x.hidden) return false;
        const top = x.getBoundingClientRect().top;
        return top >= tb && top < et;
      }).length;
      return { tb, et, between };
    });
    expect(r.et).toBeGreaterThanOrEqual(r.tb);
    expect(r.between).toBe(0);
  });
});

test.describe('book at 360', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-BAROAP-01 book has no sideways page scroll at 390 and 360', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#confirm')).toBeVisible();
    await noSidewaysScroll(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await noSidewaysScroll(page);
  });
});

test.describe('book at 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-BAROAP-08 book desktop grid unchanged at 768', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#confirm')).toBeVisible();
    const box = async (id: string) => page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().toJSON());
    for (const [a, b] of [
      ['room_id', 'date'],
      ['start_time', 'end_time'],
    ]) {
      const ra = await box(a);
      const rb = await box(b);
      expect(Math.abs(ra.top - rb.top)).toBeLessThanOrEqual(1);
      expect(Math.abs(ra.left - rb.left)).toBeGreaterThan(1);
    }
  });
});

test.describe('my bookings at 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
  });

  test('AC-MBOAP-02 my bookings tap targets are at least 44px', async ({ page }) => {
    await tapTargets(page);
  });

  test('AC-MBOAP-03 my bookings ends with 80px of space', async ({ page }) => {
    await bottomSpace(page);
  });

  test('AC-MBOAP-04 my bookings text sizes', async ({ page }) => {
    await textSizes(page);
  });

  test('AC-MBOAP-05 tabs are equal and fill the row', async ({ page }) => {
    const tabs = page.locator('[role=tab]');
    const w1 = await width(tabs.nth(0));
    const w2 = await width(tabs.nth(1));
    expect(Math.abs(w1 - w2)).toBeLessThanOrEqual(1);
    const { inner, gap } = await page.locator('.mb-tabs').evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        inner: el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
        gap: parseFloat(s.columnGap) || 0,
      };
    });
    expect(Math.abs(w1 + w2 + gap - inner)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-06 booking card is as wide as the list', async ({ page }) => {
    const row = await width(page.locator('.mb-row').first());
    const list = await width(page.locator('.mb-list'));
    expect(Math.abs(row - list)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-07 Cancel is last and fills the card', async ({ page }) => {
    const row = page.locator('.mb-row').first();
    const r = await row.evaluate((el) => {
      const kids = [...el.children] as HTMLElement[];
      const last = kids[kids.length - 1];
      const s = getComputedStyle(el);
      return {
        lastIsCancel: last.classList.contains('mb-cancel'),
        lowest: Math.max(...kids.map((k) => k.getBoundingClientRect().bottom)),
        cancelBottom: last.getBoundingClientRect().bottom,
        cancelWidth: last.getBoundingClientRect().width,
        inner: el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
      };
    });
    expect(r.lastIsCancel).toBe(true);
    expect(r.cancelBottom).toBeGreaterThanOrEqual(r.lowest - 1);
    expect(Math.abs(r.cancelWidth - r.inner)).toBeLessThanOrEqual(1);
  });
});

test.describe('my bookings at 360', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-MBOAP-01 my bookings has no sideways page scroll at 390 and 360', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    await noSidewaysScroll(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await noSidewaysScroll(page);
  });
});

test.describe('my bookings at 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-MBOAP-08 tabs keep natural width at 768', async ({ page }) => {
    await page.goto(MINE);
    await expect(page.locator('.mb-row').first()).toBeVisible();
    const grows = await page.locator('.mb-tab').evaluateAll((els) => els.map((e) => getComputedStyle(e).flexGrow));
    expect(grows).toEqual(['0', '0']);
    const tabs = await width(page.locator('.mb-tabs'));
    const header = await width(page.locator('.mb-header'));
    expect(tabs).toBeLessThan(header);
  });
});

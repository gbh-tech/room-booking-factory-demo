import { expect, test, type Locator, type Page } from '@playwright/test';

const SCHEDULE = '/#/schedule?date=2026-12-01';
const BOOK = '/#/book?room=5&date=2026-12-10&start=09:00';
const FIELDS = ['#title', '#room_id', '#date', '#start_time', '#end_time', '#attendees', '#notes'];

async function noSidewaysScroll(page: Page) {
  const r = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, w: window.innerWidth }));
  expect(r.s).toBeLessThanOrEqual(r.w);
}

async function tapTargets(page: Page) {
  const small = await page.evaluate(() => {
    const sel = '#page a, #page button, #page input, #page select, #page textarea, #page [role=tab]';
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((e) => e.checkVisibility())
      .map((e) => ({ name: (e.textContent || e.id || e.tagName).trim().slice(0, 30), h: e.getBoundingClientRect().height }))
      .filter((x) => x.h < 44);
  });
  expect(small).toEqual([]);
}

async function textSizes(page: Page) {
  const r = await page.evaluate(() => {
    const body = parseFloat(getComputedStyle(document.body).fontSize);
    const tiny: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>('#page *')) {
      if (!e.checkVisibility()) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent || '').trim() !== '');
      if (own && parseFloat(getComputedStyle(e).fontSize) < 12) tiny.push(e.className || e.tagName);
    }
    return { body, tiny };
  });
  expect(r.body).toBeGreaterThanOrEqual(15);
  expect(r.tiny).toEqual([]);
}

async function bottomSpace(page: Page) {
  const space = await page.evaluate(() => {
    const p = document.querySelector('#page')!;
    let max = 0;
    for (const e of p.querySelectorAll<HTMLElement>('*')) {
      const r = e.getBoundingClientRect();
      if (e.checkVisibility() && r.height > 0) max = Math.max(max, r.bottom);
    }
    return p.getBoundingClientRect().bottom - max;
  });
  expect(space).toBeGreaterThanOrEqual(80);
}

async function innerWidth(loc: Locator) {
  return loc.evaluate((e) => {
    const cs = getComputedStyle(e);
    return e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  });
}

const widthOf = async (loc: Locator) => (await loc.boundingBox())!.width;

for (const vp of [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
]) {
  test.describe(`sideways scroll ${vp.width}`, () => {
    test.use({ viewport: vp });

    test(`AC-SOAP-01 schedule has no sideways page scroll at 390 and 360 (${vp.width})`, async ({ page }) => {
      await page.goto(SCHEDULE);
      await expect(page.locator('.schedule-room').first()).toBeVisible();
      await noSidewaysScroll(page);
    });

    test(`AC-BAROAP-01 book has no sideways page scroll at 390 and 360 (${vp.width})`, async ({ page }) => {
      await page.goto(BOOK);
      await expect(page.locator('#title')).toBeVisible();
      await noSidewaysScroll(page);
    });

    test(`AC-MBOAP-01 my bookings has no sideways page scroll at 390 and 360 (${vp.width})`, async ({ page }) => {
      await page.goto('/#/my-bookings');
      await expect(page.locator('.mb-row').first()).toBeVisible();
      await noSidewaysScroll(page);
    });
  });
}

test.describe('schedule 360', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-SOAP-06 day navigation is one row at 360 on Dec 2', async ({ page }) => {
    await page.goto('/#/schedule?date=2026-12-02');
    const date = page.locator('.schedule-date');
    await expect(date).toHaveText('Wednesday, Dec 2');
    const info = await page.evaluate(() => {
      const nav = document.querySelector('.schedule-nav')!;
      const d = document.querySelector('.schedule-date') as HTMLElement;
      return {
        kids: [...nav.children].map((c) => ({ top: c.getBoundingClientRect().top + c.getBoundingClientRect().height / 2, right: c.getBoundingClientRect().right })),
        dateH: d.getBoundingClientRect().height,
        font: parseFloat(getComputedStyle(d).fontSize),
        iw: window.innerWidth,
      };
    });
    expect(info.kids).toHaveLength(4);
    for (const k of info.kids) {
      expect(Math.abs(k.top - info.kids[0].top)).toBeLessThanOrEqual(1);
      expect(k.right).toBeLessThanOrEqual(info.iw);
    }
    expect(info.dateH).toBeLessThan(info.font * 2);
  });
});

test.describe('schedule 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('AC-SOAP-02 schedule tap targets are at least 44px', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    await tapTargets(page);
  });

  test('AC-SOAP-03 schedule ends with 80px of space', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    await bottomSpace(page);
  });

  test('AC-SOAP-04 room column is 112px at 390', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    expect(Math.abs((await widthOf(page.locator('.schedule-room').first())) - 112)).toBeLessThanOrEqual(1);
    expect(Math.abs((await widthOf(page.locator('.schedule-head-room'))) - 112)).toBeLessThanOrEqual(1);
  });

  test('AC-SOAP-05 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await page.goto(SCHEDULE);
    const room = page.locator('.schedule-room', { hasText: 'Atlas' });
    await expect(room).toBeVisible();
    await page.evaluate(() => {
      const box = document.querySelector('.schedule-box') as HTMLElement;
      const hour = [...document.querySelectorAll<HTMLElement>('.schedule-hour')].find((h) => h.textContent?.trim() === '16:00')!;
      const roomEl = document.querySelector('.schedule-room') as HTMLElement;
      box.scrollLeft += hour.getBoundingClientRect().left - roomEl.getBoundingClientRect().right;
    });
    const res = await page.evaluate(() => {
      const name = [...document.querySelectorAll<HTMLElement>('.schedule-room-name')].find((n) => n.textContent?.trim() === 'Atlas')!;
      const r = name.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const cell = name.closest('.schedule-room') as HTMLElement;
      const probe = document.createElement('div');
      probe.style.background = 'var(--color-surface)';
      document.body.append(probe);
      const surface = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        inView: r.left >= 0 && r.right <= window.innerWidth,
        inside: !!hit && !!hit.closest('.schedule-room'),
        bg: getComputedStyle(cell).backgroundColor,
        surface,
      };
    });
    expect(res.inView).toBe(true);
    expect(res.inside).toBe(true);
    expect(res.bg).toBe(res.surface);
  });

  test('AC-SOAP-07 timeline opens at 8:00 on a phone', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    expect(await page.locator('.schedule-box').evaluate((e) => e.scrollLeft)).toBe(0);
    await expect(page.locator('.schedule-hour').first()).toHaveText('8:00');
    await expect(page.locator('.schedule-hour').first()).toBeInViewport();
  });

  test('AC-SOAP-09 schedule text sizes on a phone', async ({ page }) => {
    await page.goto(SCHEDULE);
    await expect(page.locator('.schedule-room').first()).toBeVisible();
    await textSizes(page);
  });
});

test.describe('schedule 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-SOAP-08 desktop room column stays 180px at 768', async ({ page }) => {
    await page.goto(SCHEDULE);
    const room = page.locator('.schedule-room').first();
    await expect(room).toBeVisible();
    expect(Math.abs((await widthOf(room)) - 180)).toBeLessThanOrEqual(1);
    expect(await room.evaluate((e) => getComputedStyle(e).position)).not.toBe('sticky');
  });
});

test.describe('book 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#title')).toBeVisible();
  });

  test('AC-BAROAP-02 book tap targets are at least 44px', async ({ page }) => {
    await expect(page.getByRole('link', { name: '← Back to rooms' })).toBeVisible();
    await expect(page.locator('.form-actions a')).toBeVisible();
    await tapTargets(page);
  });

  test('AC-BAROAP-03 book ends with 80px of space', async ({ page }) => {
    await bottomSpace(page);
  });

  test('AC-BAROAP-04 fields and actions fill the form at 390', async ({ page }) => {
    const inner = await innerWidth(page.locator('.book-form'));
    const targets = [...FIELDS, '#confirm', '.form-actions a'];
    for (const sel of targets) {
      expect(Math.abs((await widthOf(page.locator(sel))) - inner), sel).toBeLessThanOrEqual(1);
    }
  });

  test('AC-BAROAP-05 each field is alone on its row with the label above', async ({ page }) => {
    const rows = await page.evaluate((fields) => {
      return fields.map((f) => {
        const c = document.querySelector(f) as HTMLElement;
        const label = c.closest('label')!;
        const range = document.createRange();
        const text = [...label.childNodes].find((n) => n.nodeType === 3 && (n.textContent || '').trim() !== '')!;
        range.selectNodeContents(text);
        return { controlTop: c.getBoundingClientRect().top, labelTop: range.getBoundingClientRect().top };
      });
    }, FIELDS);
    const tops = rows.map((r) => Math.round(r.controlTop));
    expect(new Set(tops).size).toBe(FIELDS.length);
    for (const r of rows) expect(r.labelTop).toBeLessThan(r.controlTop);
  });

  test('AC-BAROAP-06 Cancel stays before Confirm booking', async ({ page }) => {
    const cancel = page.locator('.form-actions a');
    const confirm = page.locator('#confirm');
    expect((await cancel.boundingBox())!.y).toBeLessThan((await confirm.boundingBox())!.y);
    await cancel.focus();
    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
  });

  test('AC-BAROAP-07 empty title error shows under the title field', async ({ page }) => {
    await page.locator('#title').fill('');
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const err = page.locator('#title-error');
    await expect(err).toBeVisible();
    await expect(err).toHaveText('Enter a meeting title');
    const title = (await page.locator('#title').boundingBox())!;
    expect((await err.boundingBox())!.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
    expect(await err.evaluate((e) => !!e.closest('.field')?.querySelector('#title'))).toBe(true);
  });

  test('AC-BAROAP-09 book text sizes on a phone', async ({ page }) => {
    await textSizes(page);
  });
});

test.describe('book 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-BAROAP-08 desktop form grid unchanged at 768', async ({ page }) => {
    await page.goto(BOOK);
    await expect(page.locator('#title')).toBeVisible();
    const top = async (s: string) => (await page.locator(s).boundingBox())!.y;
    expect(Math.abs((await top('#room_id')) - (await top('#date')))).toBeLessThanOrEqual(1);
    expect(Math.abs((await top('#start_time')) - (await top('#end_time')))).toBeLessThanOrEqual(1);
    expect(Math.abs((await widthOf(page.locator('#attendees'))) - 120)).toBeLessThanOrEqual(1);
  });
});

test.describe('my bookings 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/my-bookings');
    await expect(page.locator('.mb-row').first()).toBeVisible();
  });

  test('AC-MBOAP-02 my bookings tap targets are at least 44px', async ({ page }) => {
    await tapTargets(page);
    await page.getByRole('tab', { name: 'Past' }).click();
    await expect(page.getByRole('tab', { name: 'Past' })).toHaveAttribute('aria-selected', 'true');
    await tapTargets(page);
  });

  test('AC-MBOAP-03 my bookings ends with 80px of space', async ({ page }) => {
    await bottomSpace(page);
  });

  test('AC-MBOAP-04 tabs are equal and fill the row', async ({ page }) => {
    const tabs = page.getByRole('tab');
    const a = await widthOf(tabs.nth(0));
    const b = await widthOf(tabs.nth(1));
    expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
    const gap = await page.locator('.mb-tabs').evaluate((e) => parseFloat(getComputedStyle(e).columnGap) || 0);
    const inner = await innerWidth(page.locator('.mb-tabs'));
    expect(Math.abs(a + b + gap - inner)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-05 each card is as wide as the list', async ({ page }) => {
    const list = await widthOf(page.locator('.mb-list'));
    const widths = await page.locator('.mb-row').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    for (const w of widths) expect(Math.abs(w - list)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-06 Cancel is last and fills the card', async ({ page }) => {
    const row = page.locator('.mb-row').first();
    const r = await row.evaluate((e) => {
      const cancel = e.querySelector('.mb-cancel') as HTMLElement;
      const sibs = [...e.children].filter((c) => c !== cancel);
      const cs = getComputedStyle(e);
      return {
        top: cancel.getBoundingClientRect().top,
        sibBottom: Math.max(...sibs.map((c) => c.getBoundingClientRect().bottom)),
        w: cancel.getBoundingClientRect().width,
        inner: e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
      };
    });
    expect(r.top).toBeGreaterThanOrEqual(r.sibBottom - 1);
    expect(Math.abs(r.w - r.inner)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-08 my bookings text sizes on a phone', async ({ page }) => {
    await textSizes(page);
  });
});

test.describe('my bookings 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-MBOAP-07 desktop tabs keep natural width at 768', async ({ page }) => {
    await page.goto('/#/my-bookings');
    await expect(page.locator('.mb-row').first()).toBeVisible();
    for (const t of await page.getByRole('tab').all()) {
      expect(await t.evaluate((e) => getComputedStyle(e).flexGrow)).toBe('0');
    }
    const tabs = await widthOf(page.locator('.mb-tabs'));
    const header = await widthOf(page.locator('.mb-header'));
    expect(tabs).toBeLessThan(header / 2);
  });
});

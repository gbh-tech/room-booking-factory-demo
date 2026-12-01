import { expect, test, type Locator, type Page } from '@playwright/test';

const SCREENS = {
  schedule: { url: '/#/schedule?date=2026-12-01', ready: '.schedule-box' },
  book: { url: '/#/book?room=2&date=2026-12-15&start=09:00', ready: '#confirm' },
  'my-bookings': { url: '/#/my-bookings', ready: '.mb-row' },
} as const;

async function open(page: Page, name: keyof typeof SCREENS, w: number, h: number) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(SCREENS[name].url);
  await page.locator(SCREENS[name].ready).first().waitFor();
}

type Box = { x: number; y: number; width: number; height: number; bottom: number; right: number };

async function innerBox(loc: Locator): Promise<Box> {
  return loc.first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const f = (v: string) => parseFloat(v) || 0;
    const left = r.left + f(s.borderLeftWidth) + f(s.paddingLeft);
    const top = r.top + f(s.borderTopWidth) + f(s.paddingTop);
    const width = r.width - f(s.borderLeftWidth) - f(s.borderRightWidth) - f(s.paddingLeft) - f(s.paddingRight);
    const height = r.height - f(s.borderTopWidth) - f(s.borderBottomWidth) - f(s.paddingTop) - f(s.paddingBottom);
    return { x: left, y: top, width, height, bottom: top + height, right: left + width };
  });
}

async function outerBox(loc: Locator): Promise<Box> {
  const b = await loc.first().boundingBox();
  if (!b) throw new Error('no box');
  return { ...b, bottom: b.y + b.height, right: b.x + b.width };
}

async function smallTargets(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('#page a, #page button, #page select, #page input, #page textarea, #page [role=tab]'))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && (el as HTMLInputElement).type !== 'hidden' && r.height < 43.5;
      })
      .map((el) => `${el.tagName}.${el.className}#${el.id}`),
  );
}

async function spaceBelow(page: Page) {
  return page.evaluate(() => {
    let max = 0;
    for (const el of Array.from(document.querySelectorAll('#page *'))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      max = Math.max(max, r.bottom + window.scrollY);
    }
    return document.documentElement.scrollHeight - max;
  });
}

const near = (a: number, b: number, tol = 1) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

test.describe('mobile frame', () => {
  for (const name of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) {
    test(`AC-PPF-01 no sideways page scroll at 390 and 360 (${name})`, async ({ page }) => {
      for (const [w, h] of [[390, 844], [360, 740]]) {
        await open(page, name, w, h);
        const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
        expect(sw).toBeLessThanOrEqual(iw);
      }
    });

    test(`AC-PPF-02 tap targets at least 44px (${name})`, async ({ page }) => {
      await open(page, name, 390, 844);
      expect(await smallTargets(page)).toEqual([]);
    });

    test(`AC-PPF-03 80px below the last item (${name})`, async ({ page }) => {
      await open(page, name, 390, 844);
      expect(await spaceBelow(page)).toBeGreaterThanOrEqual(79.5);
      const pb = await page.locator('#page').evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));
      expect(pb).toBeGreaterThanOrEqual(80);
    });

    test(`AC-PPF-04 text sizes (${name})`, async ({ page }) => {
      await open(page, name, 390, 844);
      const body = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
      expect(body).toBeGreaterThanOrEqual(15);
      const tiny = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>('body *'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim());
            return own && r.width > 0 && r.height > 0 && parseFloat(getComputedStyle(el).fontSize) < 12;
          })
          .map((el) => el.className),
      );
      expect(tiny).toEqual([]);
    });
  }
});

test.describe('schedule on a phone', () => {
  test('AC-SOAP-01 room column is 112px at 390', async ({ page }) => {
    await open(page, 'schedule', 390, 844);
    near((await outerBox(page.locator('.schedule-room'))).width, 112);
    near((await outerBox(page.locator('.schedule-head-room'))).width, 112);
  });

  test('AC-SOAP-02 timeline opens at 08:00', async ({ page }) => {
    await open(page, 'schedule', 390, 844);
    expect(await page.locator('.schedule-box').evaluate((el) => el.scrollLeft)).toBe(0);
    const room = await outerBox(page.locator('.schedule-room'));
    const hour = await outerBox(page.locator('.schedule-hour', { hasText: '8:00' }));
    expect(hour.x).toBeGreaterThanOrEqual(room.right - 1);
  });

  test('AC-SOAP-03 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await open(page, 'schedule', 390, 844);
    await page.locator('.schedule-box').evaluate((box) => {
      const track = box.querySelector('.schedule-track') as HTMLElement;
      const hour = Array.from(box.querySelectorAll<HTMLElement>('.schedule-hour')).find((h) => h.textContent?.trim() === '16:00')!;
      box.scrollLeft += hour.getBoundingClientRect().left - track.getBoundingClientRect().left;
    });
    expect(await page.locator('.schedule-box').evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    const inside = await page.evaluate(() => {
      const row = document.querySelector('.schedule-row[data-room-id]') as HTMLElement;
      const name = row.querySelector('.schedule-room-name') as HTMLElement;
      const r = name.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!hit && !!hit.closest('.schedule-room') && row.contains(hit) && name.textContent === 'Atlas';
    });
    expect(inside).toBe(true);
    const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(sw).toBeLessThanOrEqual(iw);
  });

  test('AC-SOAP-04 day navigation is one row at 360 on Dec 2', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/#/schedule?date=2026-12-02');
    await page.locator('.schedule-box').waitFor();
    const tops = await page.locator('.schedule-nav > *').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }));
    for (const t of tops) near(t, tops[0]);
    const nav = await outerBox(page.locator('.schedule-nav'));
    const iw = await page.evaluate(() => window.innerWidth);
    expect(nav.right).toBeLessThanOrEqual(iw);
    const date = page.locator('.schedule-date');
    await expect(date).toHaveText('Wednesday, Dec 2');
    const [s, c] = await date.evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(s).toBeLessThanOrEqual(c);
    const d = await outerBox(date);
    expect(d.right).toBeLessThanOrEqual(iw);
  });

  test('AC-SOAP-05 room column stays 180px at 768', async ({ page }) => {
    await open(page, 'schedule', 768, 900);
    near((await outerBox(page.locator('.schedule-room'))).width, 180);
  });
});

test.describe('book on a phone', () => {
  const ids = ['#title', '#room_id', '#date', '#start_time', '#end_time', '#attendees', '#notes'];

  test('AC-BAROAP-01 every field is alone and full width at 390', async ({ page }) => {
    await open(page, 'book', 390, 844);
    const form = await innerBox(page.locator('.book-form'));
    let prevTop = -1;
    for (const id of ids) {
      const c = await outerBox(page.locator(`.book-form ${id}`));
      near(c.width, form.width);
      expect(c.y).toBeGreaterThan(prevTop);
      prevTop = c.y;
      const label = await outerBox(page.locator('.book-form label').filter({ has: page.locator(id) }));
      expect(label.y).toBeLessThan(c.y);
    }
  });

  test('AC-BAROAP-02 Cancel and Confirm are full width, Cancel first', async ({ page }) => {
    await open(page, 'book', 390, 844);
    const form = await innerBox(page.locator('.book-form'));
    const cancel = page.locator('.book-form a', { hasText: 'Cancel' });
    const confirm = page.locator('#confirm');
    near((await outerBox(cancel)).width, form.width);
    near((await outerBox(confirm)).width, form.width);
    expect((await outerBox(cancel)).y).toBeLessThan((await outerBox(confirm)).y);
    const order = await page.evaluate(() => {
      const c = document.querySelector('.form-actions a')!;
      const k = document.querySelector('#confirm')!;
      return !!(c.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order).toBe(true);
  });

  test('AC-BAROAP-03 empty title error shows under the title', async ({ page }) => {
    await open(page, 'book', 390, 844);
    await page.locator('#title').fill('');
    await page.locator('#confirm').click();
    const err = page.locator('#title-error');
    await expect(err).toContainText('Enter a meeting title');
    expect((await outerBox(err)).y).toBeGreaterThanOrEqual((await outerBox(page.locator('#title'))).bottom - 1);
  });

  test('AC-BAROAP-04 form grid unchanged at 768', async ({ page }) => {
    await open(page, 'book', 768, 900);
    const top = async (id: string) => (await outerBox(page.locator(id))).y;
    near(await top('#room_id'), await top('#date'));
    near(await top('#start_time'), await top('#end_time'));
  });
});

test.describe('my bookings on a phone', () => {
  test('AC-MBOAP-01 tabs are equal and fill the row at 390', async ({ page }) => {
    await open(page, 'my-bookings', 390, 844);
    const tabs = page.locator('.mb-tab');
    const a = await outerBox(tabs.first());
    const b = await outerBox(tabs.last());
    const row = await innerBox(page.locator('.mb-tabs'));
    near(a.width, b.width);
    near(a.x, row.x);
    near(b.right, row.right);
    expect(a.height).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
  });

  test('AC-MBOAP-02 Cancel is last and as wide as the card', async ({ page }) => {
    await open(page, 'my-bookings', 390, 844);
    const card = page.locator('.mb-row').first();
    near((await outerBox(card)).width, (await outerBox(page.locator('.mb-list'))).width);
    const cancel = card.locator(':scope > *').last();
    await expect(cancel).toHaveClass(/mb-cancel/);
    near((await outerBox(cancel)).width, (await innerBox(card)).width);
    const top = (await outerBox(cancel)).y;
    const bottoms = await card.locator(':scope > *').evaluateAll((els) => els.slice(0, -1).map((e) => e.getBoundingClientRect().bottom));
    for (const bt of bottoms) expect(top).toBeGreaterThanOrEqual(bt - 1);
  });

  test('AC-MBOAP-03 tabs keep natural width at 768', async ({ page }) => {
    await open(page, 'my-bookings', 768, 900);
    const tabs = await outerBox(page.locator('.mb-tabs'));
    const header = await outerBox(page.locator('.mb-header'));
    expect(tabs.width).toBeLessThan(header.width / 2);
    const a = await outerBox(page.locator('.mb-tab').first());
    const b = await outerBox(page.locator('.mb-tab').last());
    expect(Math.abs(a.width - b.width)).toBeGreaterThan(1);
  });
});

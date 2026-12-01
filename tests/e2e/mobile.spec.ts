import { expect, test, type Page } from '@playwright/test';

// The server clock is fixed by APP_NOW=2026-12-01T10:40 in playwright.config.ts.
// Read-only: nothing here creates or cancels a booking.
const SCREENS = [
  { name: 'schedule', url: '/#/schedule?date=2026-12-01', ready: '.schedule-row' },
  { name: 'book', url: '/#/book', ready: '#title' },
  { name: 'my-bookings', url: '/#/my-bookings', ready: '.mb-row' },
];

async function open(page: Page, url: string, ready: string) {
  await page.goto(url);
  await expect(page.locator(`#page ${ready}`).first()).toBeVisible();
}

/** Width available to children: clientWidth minus horizontal padding. */
const inner = (loc: ReturnType<Page['locator']>) =>
  loc.evaluate((e) => {
    const s = getComputedStyle(e);
    return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  });

const widthOf = async (loc: ReturnType<Page['locator']>) => (await loc.boundingBox())!.width;

test.describe('mobile 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('AC-PFFBS-02 controls are at least 44px at 390', async ({ page }) => {
    for (const s of SCREENS) {
      await open(page, s.url, s.ready);
      const heights = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('#page button, #page a, #page select, #page input, #page [role=tab]')]
          .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden')
          .map((e) => ({ label: e.textContent?.trim() || e.id, h: e.getBoundingClientRect().height })),
      );
      expect(heights.length).toBeGreaterThan(0);
      for (const c of heights) expect(c.h, `${s.name}: ${c.label}`).toBeGreaterThanOrEqual(43.5);
    }
  });

  test('AC-PFFBS-03 80px below last item at 390', async ({ page }) => {
    for (const s of SCREENS) {
      await open(page, s.url, s.ready);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const gap = await page.evaluate(() => {
        const items = [...document.querySelectorAll<HTMLElement>('#page *')].filter(
          (e) => e.getClientRects().length > 0 && !e.closest('dialog:not([open])'),
        );
        const bottom = Math.max(...items.map((e) => e.getBoundingClientRect().bottom));
        return document.documentElement.scrollHeight - (bottom + window.scrollY);
      });
      expect(gap, s.name).toBeGreaterThanOrEqual(79);
    }
  });

  test('AC-PFFBS-04 text sizes at 390', async ({ page }) => {
    for (const s of SCREENS) {
      await open(page, s.url, s.ready);
      const r = await page.evaluate(() => {
        const body = parseFloat(getComputedStyle(document.body).fontSize);
        const small: string[] = [];
        for (const e of document.querySelectorAll<HTMLElement>('#page *')) {
          if (e.getClientRects().length === 0) continue;
          const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
          if (own && parseFloat(getComputedStyle(e).fontSize) < 12) small.push(e.className || e.tagName);
        }
        return { body, small };
      });
      expect(r.body, s.name).toBeGreaterThanOrEqual(15);
      expect(r.small, s.name).toEqual([]);
    }
  });

  test('AC-SOAP-01 room column 112px at 390', async ({ page }) => {
    await open(page, SCREENS[0].url, SCREENS[0].ready);
    expect(await widthOf(page.locator('.schedule-room').first())).toBeCloseTo(112, 0);
    expect(await widthOf(page.locator('.schedule-head-room'))).toBeCloseTo(112, 0);
  });

  test('AC-SOAP-02 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await open(page, SCREENS[0].url, SCREENS[0].ready);
    await page.locator('.schedule-box').evaluate((e) => {
      e.scrollLeft = e.scrollWidth;
    });
    await expect(page.locator('.schedule-hour', { hasText: '16:00' })).toBeInViewport();
    const atlas = page.locator('.schedule-room-name', { hasText: 'Atlas' });
    await expect(atlas).toBeInViewport({ ratio: 1 });
    const covered = await atlas.evaluate((e) => {
      const r = e.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + 4, r.top + r.height / 2);
      return !!top && !e.closest('.schedule-room')!.contains(top);
    });
    expect(covered).toBe(false);
  });

  test('AC-SOAP-03 bookings pass under the room column', async ({ page }) => {
    await open(page, SCREENS[0].url, SCREENS[0].ready);
    // Scroll so the 10:00 Design crit block starts under the room column.
    await page.locator('.schedule-box').evaluate((e) => {
      e.scrollLeft = 300;
    });
    const room = page.locator('.schedule-room').first();
    const bg = await room.evaluate((e) => getComputedStyle(e).backgroundColor);
    const surface = await page.evaluate(() => {
      const d = document.createElement('div');
      d.style.background = 'var(--color-surface)';
      document.body.appendChild(d);
      const c = getComputedStyle(d).backgroundColor;
      d.remove();
      return c;
    });
    expect(bg).toBe(surface);
    const z = await room.evaluate((e) => ({ pos: getComputedStyle(e).position, z: getComputedStyle(e).zIndex }));
    expect(z.pos).toBe('sticky');
    const overlaps = await page.evaluate(() => {
      const r = document.querySelector('.schedule-room')!.getBoundingClientRect();
      const x = r.right - 4;
      const y = r.top + r.height / 2;
      return document.elementFromPoint(x, y)!.closest('.schedule-room') !== null;
    });
    expect(overlaps).toBe(true);
    expect(Number(z.z)).toBeGreaterThan(0);
  });

  test('AC-SOAP-05 opens at 08:00', async ({ page }) => {
    await open(page, SCREENS[0].url, SCREENS[0].ready);
    expect(await page.locator('.schedule-box').evaluate((e) => e.scrollLeft)).toBe(0);
    const first = page.locator('.schedule-hour').first();
    await expect(first).toHaveText('8:00');
    const hb = (await first.boundingBox())!;
    const rb = (await page.locator('.schedule-room').first().boundingBox())!;
    expect(hb.x).toBeGreaterThanOrEqual(rb.x + rb.width - 1);
  });

  test('AC-BAROAP-01 fields fill the form at 390', async ({ page }) => {
    await open(page, SCREENS[1].url, SCREENS[1].ready);
    const w = await inner(page.locator('.book-form'));
    for (const id of ['title', 'room_id', 'date', 'start_time', 'end_time', 'attendees', 'notes']) {
      expect(Math.abs((await widthOf(page.locator(`#${id}`))) - w), id).toBeLessThanOrEqual(1);
    }
  });

  test('AC-BAROAP-02 actions fill the form in order', async ({ page }) => {
    await open(page, SCREENS[1].url, SCREENS[1].ready);
    const w = await inner(page.locator('.book-form'));
    const cancel = (await page.locator('.form-actions a').boundingBox())!;
    const confirm = (await page.locator('#confirm').boundingBox())!;
    expect(cancel.y).toBeLessThan(confirm.y);
    expect(Math.abs(cancel.width - w)).toBeLessThanOrEqual(1);
    expect(Math.abs(confirm.width - w)).toBeLessThanOrEqual(1);
  });

  test('AC-BAROAP-03 empty title error under the field', async ({ page }) => {
    await open(page, SCREENS[1].url, SCREENS[1].ready);
    await page.locator('#title').fill('');
    await page.locator('#confirm').click();
    const err = page.locator('#title-error');
    await expect(err).toHaveText('Enter a meeting title');
    const t = (await page.locator('#title').boundingBox())!;
    const e = (await err.boundingBox())!;
    expect(e.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
  });

  test('AC-MBOAP-01 tabs equal and fill the row', async ({ page }) => {
    await open(page, SCREENS[2].url, SCREENS[2].ready);
    const tabs = page.locator('.mb-tab');
    const a = (await tabs.nth(0).boundingBox())!;
    const b = (await tabs.nth(1).boundingBox())!;
    const row = await inner(page.locator('.mb-tabs'));
    const gap = b.x - (a.x + a.width);
    expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(a.width + gap + b.width - row)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-02 cards as wide as the list', async ({ page }) => {
    await open(page, SCREENS[2].url, SCREENS[2].ready);
    const list = await widthOf(page.locator('.mb-list'));
    expect(Math.abs((await widthOf(page.locator('.mb-row').first())) - list)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-03 Cancel is last and full width', async ({ page }) => {
    await open(page, SCREENS[2].url, SCREENS[2].ready);
    const card = page.locator('.mb-row').first();
    const w = await inner(card);
    const cancel = card.locator('.mb-cancel');
    expect(await cancel.evaluate((e) => e === e.parentElement!.lastElementChild)).toBe(true);
    expect(Math.abs((await widthOf(cancel)) - w)).toBeLessThanOrEqual(1);
  });
});

test.describe('mobile 360x740', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-PFFBS-01 no sideways scroll at 390 and 360', async ({ page }) => {
    for (const vp of [{ width: 360, height: 740 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      for (const s of SCREENS) {
        await open(page, s.url, s.ready);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(over, `${s.name} at ${vp.width}`).toBeLessThanOrEqual(0);
        const right = await page.evaluate(() =>
          Math.max(
            ...[...document.querySelectorAll<HTMLElement>('#page *')]
              .filter((e) => e.getClientRects().length > 0 && !e.closest('.schedule-box'))
              .map((e) => e.getBoundingClientRect().right),
          ),
        );
        expect(right, `${s.name} at ${vp.width}`).toBeLessThanOrEqual(vp.width);
      }
    }
  });

  test('AC-SOAP-04 day nav is one row at 360 on Dec 2', async ({ page }) => {
    await open(page, '/#/schedule?date=2026-12-02', '.schedule-row');
    const date = page.locator('.schedule-date');
    await expect(date).toHaveText('Wednesday, Dec 2');
    const items = page.locator('.schedule-nav > *');
    const boxes = [];
    for (let i = 0; i < (await items.count()); i++) boxes.push((await items.nth(i).boundingBox())!);
    const top = boxes[0].y;
    for (const b of boxes) {
      expect(Math.abs(b.y + b.height / 2 - (top + boxes[0].height / 2))).toBeLessThanOrEqual(2);
      expect(b.x + b.width).toBeLessThanOrEqual(360);
    }
    expect(await date.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  });
});

test.describe('desktop 768x900', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-SOAP-06 desktop room column 180px at 768', async ({ page }) => {
    await open(page, SCREENS[0].url, SCREENS[0].ready);
    expect(await widthOf(page.locator('.schedule-room').first())).toBeCloseTo(180, 0);
  });

  test('AC-BAROAP-04 desktop grid at 768', async ({ page }) => {
    await open(page, SCREENS[1].url, SCREENS[1].ready);
    const y = async (id: string) => Math.round((await page.locator(`#${id}`).boundingBox())!.y);
    expect(await y('room_id')).toBe(await y('date'));
    expect(await y('start_time')).toBe(await y('end_time'));
    expect(await y('start_time')).toBeGreaterThan(await y('room_id'));
  });

  test('AC-MBOAP-04 desktop tabs at 768', async ({ page }) => {
    await open(page, SCREENS[2].url, SCREENS[2].ready);
    const tabs = await widthOf(page.locator('.mb-tabs'));
    const row = await inner(page.locator('.mb-header'));
    expect(tabs).toBeLessThan(row - 100);
  });
});

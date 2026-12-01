import { expect, test, type Page } from '@playwright/test';

type Screen = { name: string; url: string; ready: (page: Page) => Promise<void> };

const SCREENS: Screen[] = [
  {
    name: 'schedule',
    url: '/#/schedule?date=2026-12-01',
    ready: (page) => expect(page.locator('.schedule-row').first()).toBeVisible(),
  },
  {
    name: 'book',
    url: '/#/book?room=1&date=2026-12-01&start=13:00',
    ready: (page) => expect(page.locator('#end_time')).toHaveValue('14:00'),
  },
  {
    name: 'my bookings',
    url: '/#/my-bookings',
    ready: (page) => expect(page.locator('.mb-row').first()).toBeVisible(),
  },
];

async function open(page: Page, screen: Screen, width: number, height = 844) {
  await page.setViewportSize({ width, height });
  await page.goto(screen.url);
  await screen.ready(page);
}

const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

async function expectTapTargets(page: Page) {
  const boxes = await page.locator('#page button, #page a, #page select, #page input').evaluateAll((els) =>
    els
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
      })
      .map((e) => ({ label: e.outerHTML.slice(0, 60), h: e.getBoundingClientRect().height })),
  );
  expect(boxes.length).toBeGreaterThan(0);
  for (const b of boxes) expect(b.h, b.label).toBeGreaterThanOrEqual(43.5);
}

async function bottomSpace(page: Page) {
  return page.evaluate(() => {
    let max = 0;
    for (const e of document.querySelectorAll('#page *')) {
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) max = Math.max(max, r.bottom + window.scrollY);
    }
    // scrollHeight is rounded to whole pixels; round the content edge the same way
    return document.documentElement.scrollHeight - Math.round(max);
  });
}

async function expectText(page: Page) {
  const body = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(body).toBeGreaterThanOrEqual(15);
  const sizes = await page.evaluate(() => {
    const out: { text: string; size: number }[] = [];
    const walker = document.createTreeWalker(document.querySelector('#page') as Node, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent ?? '').trim();
      const p = n.parentElement;
      if (text && p && p.getBoundingClientRect().width > 0) {
        out.push({ text: text.slice(0, 30), size: parseFloat(getComputedStyle(p).fontSize) });
      }
    }
    return out;
  });
  expect(sizes.length).toBeGreaterThan(0);
  for (const s of sizes) expect(s.size, s.text).toBeGreaterThanOrEqual(12);
}

const innerWidth = (page: Page, sel: string) =>
  page.locator(sel).first().evaluate((e) => {
    const cs = getComputedStyle(e);
    return e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  });

const width = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!.width;

const [schedule, book, myBookings] = SCREENS;
const ids = {
  schedule: ['01', '02', '03', '08'],
  book: ['01', '02', '03', '08'],
  'my bookings': ['01', '02', '03', '07'],
};
const prefix = { schedule: 'AC-SOAP', book: 'AC-BAROAP', 'my bookings': 'AC-MBOAP' };

// Generated titles (literal copies so they can be searched):
// AC-SOAP-01 schedule has no page overflow at 390 and 360
// AC-SOAP-02 schedule tap targets are at least 44px
// AC-SOAP-03 schedule ends with 80px of space
// AC-SOAP-08 schedule text is at least 12px
// AC-BAROAP-01 book has no page overflow at 390 and 360
// AC-BAROAP-02 book tap targets are at least 44px
// AC-BAROAP-03 book ends with 80px of space
// AC-BAROAP-08 book text is at least 12px
// AC-MBOAP-01 my bookings has no page overflow at 390 and 360
// AC-MBOAP-02 my bookings tap targets are at least 44px
// AC-MBOAP-03 my bookings ends with 80px of space
// AC-MBOAP-07 my bookings text is at least 12px
for (const screen of SCREENS) {
  const p = prefix[screen.name as keyof typeof prefix];
  const [overflow, taps, space, text] = ids[screen.name as keyof typeof ids];

  test(`${p}-${overflow} ${screen.name} has no page overflow at 390 and 360`, async ({ page }) => {
    for (const [w, h] of [[390, 844], [360, 740]]) {
      await open(page, screen, w, h);
      expect(await noSideScroll(page), `${w}px`).toBe(true);
    }
  });

  test(`${p}-${taps} ${screen.name} tap targets are at least 44px`, async ({ page }) => {
    await open(page, screen, 390);
    await expectTapTargets(page);
  });

  test(`${p}-${space} ${screen.name} ends with 80px of space`, async ({ page }) => {
    await open(page, screen, 390);
    expect(await bottomSpace(page)).toBeGreaterThanOrEqual(80);
  });

  test(`${p}-${text} ${screen.name} text is at least 12px`, async ({ page }) => {
    await open(page, screen, 390);
    await expectText(page);
  });
}

test('AC-SOAP-04 room column is 112px and Atlas stays visible at 16:00', async ({ page }) => {
  await open(page, schedule, 390);
  expect(await width(page, '.schedule-room')).toBeCloseTo(112, 0);
  await page.locator('.schedule-box').evaluate((e) => {
    const hour = [...e.querySelectorAll('.schedule-hour')].find((h) => h.textContent === '16:00') as HTMLElement;
    e.scrollLeft += hour.getBoundingClientRect().left - e.getBoundingClientRect().left - 112;
  });
  const covered = await page.evaluate(() => {
    const room = document.querySelector('.schedule-room-name') as HTMLElement;
    const r = room.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + 8, r.top + r.height / 2);
    return !!top && !!top.closest('.schedule-room');
  });
  expect(await page.locator('.schedule-room-name').first().innerText()).toContain('Atlas');
  expect(covered).toBe(true);
  await expect(page.locator('.schedule-room-name').first()).toBeInViewport();
});

test('AC-SOAP-05 timeline opens at 08:00', async ({ page }) => {
  await open(page, schedule, 390);
  expect(await page.locator('.schedule-box').evaluate((e) => e.scrollLeft)).toBe(0);
  const room = await page.locator('.schedule-room').first().boundingBox();
  const hour = await page.locator('.schedule-hour').first().boundingBox();
  expect(hour!.x).toBeGreaterThanOrEqual(room!.x + room!.width - 1);
  expect(hour!.x + hour!.width).toBeLessThanOrEqual(390);
});

test('AC-SOAP-06 desktop room column stays 180px at 768', async ({ page }) => {
  await open(page, schedule, 768, 900);
  expect(await width(page, '.schedule-room')).toBeCloseTo(180, 0);
});

test('AC-SOAP-07 day navigation is one row at 360 on Dec 2', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/#/schedule?date=2026-12-02');
  await expect(page.locator('.schedule-date')).toHaveText('Wednesday, Dec 2');
  const items = await page.locator('.schedule-nav').evaluate((nav) =>
    [...nav.children].map((c) => {
      const r = c.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, right: r.right, scrollW: c.scrollWidth, clientW: c.clientWidth };
    }),
  );
  expect(items.length).toBeGreaterThanOrEqual(4);
  for (const i of items) {
    expect(Math.abs(i.top - items[0].top)).toBeLessThan(items[0].bottom - items[0].top);
    expect(i.right).toBeLessThanOrEqual(360);
    expect(i.scrollW).toBeLessThanOrEqual(i.clientW + 1);
  }
  expect(await noSideScroll(page)).toBe(true);
});

test('AC-BAROAP-04 each field fills the form width', async ({ page }) => {
  await open(page, book, 390);
  const inner = await innerWidth(page, '.book-form');
  for (const sel of ['#title', '#room_id', '#date', '#start_time', '#end_time', '#attendees', '#notes']) {
    expect(Math.abs((await width(page, sel)) - inner), sel).toBeLessThanOrEqual(1);
    const field = page.locator(sel);
    const label = await field.locator('xpath=ancestor::label').boundingBox();
    const box = await field.boundingBox();
    expect(label!.y, sel).toBeLessThan(box!.y);
    expect(box!.x, sel).toBeLessThanOrEqual(label!.x + 1);
  }
  const ys = await page.locator('#title, #room_id, #date, #start_time, #end_time, #attendees, #notes').evaluateAll(
    (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)),
  );
  expect(new Set(ys).size).toBe(ys.length);
});

test('AC-BAROAP-05 Cancel and Confirm booking fill the form width in order', async ({ page }) => {
  await open(page, book, 390);
  const inner = await innerWidth(page, '.book-form');
  const cancel = await page.locator('.form-actions').getByText('Cancel', { exact: true }).boundingBox();
  const confirm = await page.locator('#confirm').boundingBox();
  expect(cancel!.y).toBeLessThan(confirm!.y);
  expect(Math.abs(cancel!.width - inner)).toBeLessThanOrEqual(1);
  expect(Math.abs(confirm!.width - inner)).toBeLessThanOrEqual(1);
});

test('AC-BAROAP-06 empty title error shows under the title field', async ({ page }) => {
  await open(page, book, 390);
  await page.locator('#confirm').click();
  const err = page.locator('#title-error');
  await expect(err).toBeVisible();
  const e = await err.boundingBox();
  const t = await page.locator('#title').boundingBox();
  expect(e!.y).toBeGreaterThanOrEqual(t!.y + t!.height - 1);
  expect(e!.y - (t!.y + t!.height)).toBeLessThan(40);
});

test('AC-BAROAP-07 desktop form grid unchanged at 768', async ({ page }) => {
  await open(page, book, 768, 900);
  const top = async (sel: string) => Math.round((await page.locator(sel).boundingBox())!.y);
  expect(await top('#room_id')).toBe(await top('#date'));
  expect(await top('#start_time')).toBe(await top('#end_time'));
  expect(await top('#start_time')).toBeGreaterThan(await top('#room_id'));
});

test('AC-MBOAP-04 tabs are equal and fill the row', async ({ page }) => {
  await open(page, myBookings, 390);
  const tabs = await page.locator('.mb-tab').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  expect(Math.abs(tabs[0] - tabs[1])).toBeLessThanOrEqual(1);
  const row = await innerWidth(page, '.mb-tabs');
  const gap = await page.locator('.mb-tabs').evaluate((e) => parseFloat(getComputedStyle(e).columnGap));
  expect(Math.abs(tabs[0] + tabs[1] + gap - row)).toBeLessThanOrEqual(1);
});

test('AC-MBOAP-05 first card\'s Cancel fills the card width', async ({ page }) => {
  await open(page, myBookings, 390);
  const row = page.locator('.mb-row').filter({ has: page.locator('.mb-cancel') }).first();
  const card = await row.boundingBox();
  const list = await page.locator('.mb-list').boundingBox();
  expect(Math.abs(card!.width - list!.width)).toBeLessThanOrEqual(1);
  const inner = await row.evaluate((e) => {
    const cs = getComputedStyle(e);
    return e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  });
  const cancel = await row.locator('.mb-cancel').boundingBox();
  expect(Math.abs(cancel!.width - inner)).toBeLessThanOrEqual(1);
  expect(await row.evaluate((e) => (e.lastElementChild as HTMLElement).classList.contains('mb-cancel'))).toBe(true);
});

test('AC-MBOAP-06 desktop tabs keep natural width at 768', async ({ page }) => {
  await open(page, myBookings, 768, 900);
  const tabs = await width(page, '.mb-tabs');
  const header = await width(page, '.mb-header');
  expect(tabs).toBeLessThan(header - 40);
});

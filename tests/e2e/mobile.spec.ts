import { expect, test, type Page } from '@playwright/test';

// Read-only: this spec never books, cancels or deletes anything on the shared e2e db.
const SCHEDULE = '/#/schedule?date=2026-12-01';
const BOOK = '/#/book?room=1&date=2026-12-01&start=13:00';
const MINE = '/#/my-bookings';

async function noSideScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
}

async function shortTargets(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('main#page a, main#page button, main#page select, main#page input, main#page textarea, main#page [role=tab]'))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden], dialog:not([open])');
      })
      .filter((el) => el.getBoundingClientRect().height < 44)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}:${el.getBoundingClientRect().height}`),
  );
}

async function bottomSpace(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector('main#page') as HTMLElement;
    const last = main.lastElementChild as HTMLElement;
    // scrollHeight is rounded to whole pixels, the bounding box is not
    return Math.round(document.documentElement.scrollHeight - (last.getBoundingClientRect().bottom + window.scrollY));
  });
}

async function smallText(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector('main#page') as HTMLElement;
    const small = Array.from(main.querySelectorAll<HTMLElement>('*'))
      .filter((el) => Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== ''))
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
    return { small, body: getComputedStyle(main).fontSize };
  });
}

const loadSchedule = async (page: Page, url = SCHEDULE) => {
  await page.goto(url);
  await expect(page.locator('.schedule-row').first().locator('.schedule-room-name')).toHaveText('Atlas');
};
const loadBook = async (page: Page) => {
  await page.goto(BOOK);
  await expect(page.locator('#title')).toBeVisible();
};
const loadMine = async (page: Page) => {
  await page.goto(MINE);
  await expect(page.locator('.mb-row').first()).toBeVisible();
};

const box = async (loc: ReturnType<Page['locator']>) => {
  const b = await loc.boundingBox();
  if (!b) throw new Error('missing bounding box');
  return b;
};

test.describe('schedule on a phone 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('AC-SOAP-01 schedule has no sideways page scroll at 390 and 360', async ({ page }) => {
    await loadSchedule(page);
    expect(await noSideScroll(page)).toBe(true);
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await noSideScroll(page)).toBe(true);
  });

  test('AC-SOAP-02 schedule tap targets are at least 44px', async ({ page }) => {
    await loadSchedule(page);
    expect(await shortTargets(page)).toEqual([]);
  });

  test('AC-SOAP-03 schedule ends with 80px of space', async ({ page }) => {
    await loadSchedule(page);
    expect(await bottomSpace(page)).toBeGreaterThanOrEqual(80);
  });

  test('AC-SOAP-05 schedule room column is 112px at 390', async ({ page }) => {
    await loadSchedule(page);
    const b = await box(page.locator('.schedule-room').first());
    expect(Math.abs(b.width - 112)).toBeLessThanOrEqual(1);
  });

  test('AC-SOAP-06 Atlas stays visible after scrolling to 16:00', async ({ page }) => {
    await loadSchedule(page);
    await page.evaluate(() => {
      const box = document.querySelector('.schedule-box') as HTMLElement;
      const hour = Array.from(document.querySelectorAll<HTMLElement>('.schedule-hour')).find((h) => h.textContent?.trim() === '16:00')!;
      box.scrollLeft = hour.offsetLeft - 112;
    });
    const name = page.locator('.schedule-row').first().locator('.schedule-room-name');
    const b = await box(name);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(390);
    const covered = await page.evaluate(() => {
      const n = document.querySelector('.schedule-row .schedule-room-name') as HTMLElement;
      const r = n.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!top?.closest('.schedule-room');
    });
    expect(covered).toBe(true);
  });

  test('AC-SOAP-08 timeline opens at 08:00 on a phone', async ({ page }) => {
    await loadSchedule(page);
    expect(await page.locator('.schedule-box').evaluate((el) => el.scrollLeft)).toBe(0);
    await expect(page.locator('.schedule-hour').first()).toHaveText('8:00');
    const hour = await box(page.locator('.schedule-hour').first());
    const room = await box(page.locator('.schedule-head-room'));
    expect(Math.abs(hour.x - (room.x + room.width))).toBeLessThanOrEqual(1);
  });

  test('AC-SOAP-09 timeline keeps its 780px width on a phone', async ({ page }) => {
    await loadSchedule(page);
    const b = await box(page.locator('.schedule-track').first());
    expect(Math.abs(b.width - 780)).toBeLessThanOrEqual(1);
  });

  test('AC-SOAP-10 schedule text sizes on a phone', async ({ page }) => {
    await loadSchedule(page);
    const t = await smallText(page);
    expect(t.small).toEqual([]);
    expect(t.body).toBe('15px');
  });
});

test.describe('schedule on a phone 360', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('AC-SOAP-07 day nav is one row at 360 on Dec 2', async ({ page }) => {
    await loadSchedule(page, '/#/schedule?date=2026-12-02');
    const nav = page.locator('.schedule-nav');
    await expect(page.locator('.schedule-date')).toHaveText('Wednesday, Dec 2');
    // the date text is shorter than the 44px buttons and centred, so compare vertical centres, not tops
    const mids = await nav.evaluate((el) =>
      Array.from(el.children).map((c) => {
        const r = c.getBoundingClientRect();
        return r.top + r.height / 2;
      }),
    );
    for (const m of mids) expect(Math.abs(m - mids[0])).toBeLessThanOrEqual(1);
    const nb = await box(nav);
    expect(nb.x + nb.width).toBeLessThanOrEqual(360);
    const fits = await page.locator('.schedule-date').evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
    const kids = await nav.evaluate((el) => Math.max(...Array.from(el.children).map((c) => c.getBoundingClientRect().right)));
    expect(kids).toBeLessThanOrEqual(360);
  });
});

test.describe('schedule at 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-SOAP-04 schedule room column stays 180px at 768', async ({ page }) => {
    await loadSchedule(page);
    const b = await box(page.locator('.schedule-room').first());
    expect(Math.abs(b.width - 180)).toBeLessThanOrEqual(1);
  });
});

test.describe('book on a phone 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('AC-BAROAP-01 book has no sideways page scroll at 390 and 360', async ({ page }) => {
    await loadBook(page);
    expect(await noSideScroll(page)).toBe(true);
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await noSideScroll(page)).toBe(true);
  });

  test('AC-BAROAP-02 book tap targets are at least 44px', async ({ page }) => {
    await loadBook(page);
    expect(await shortTargets(page)).toEqual([]);
  });

  test('AC-BAROAP-03 book ends with 80px of space', async ({ page }) => {
    await loadBook(page);
    expect(await bottomSpace(page)).toBeGreaterThanOrEqual(80);
  });

  test('AC-BAROAP-05 each field is full width with its label above', async ({ page }) => {
    await loadBook(page);
    const inner = await page.locator('.book-form').evaluate((f) => {
      const s = getComputedStyle(f);
      return f.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    });
    const fields = page.locator('.book-form .field');
    const n = await fields.count();
    expect(n).toBeGreaterThan(0);
    const tops: number[] = [];
    for (let i = 0; i < n; i++) {
      const f = fields.nth(i);
      const control = f.locator('input, select, textarea');
      const c = await box(control);
      expect(Math.abs(c.width - inner)).toBeLessThanOrEqual(1);
      const label = await f.locator('label').evaluate((l) => {
        const range = document.createRange();
        range.selectNodeContents(l.firstChild as Node);
        return range.getBoundingClientRect().top;
      });
      expect(label).toBeLessThan(c.y);
      tops.push(c.y);
    }
    expect(new Set(tops).size).toBe(n);
  });

  test('AC-BAROAP-06 Cancel then Confirm booking are full width', async ({ page }) => {
    await loadBook(page);
    const inner = await page.locator('.book-form').evaluate((f) => {
      const s = getComputedStyle(f);
      return f.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    });
    const cancel = await box(page.locator('.form-actions').getByText('Cancel'));
    const confirm = await box(page.getByRole('button', { name: 'Confirm booking' }));
    expect(Math.abs(cancel.width - inner)).toBeLessThanOrEqual(1);
    expect(Math.abs(confirm.width - inner)).toBeLessThanOrEqual(1);
    expect(cancel.y).toBeLessThan(confirm.y);
  });

  test('AC-BAROAP-07 empty title shows the error under the title', async ({ page }) => {
    await loadBook(page);
    await page.locator('#title').fill('');
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    const err = page.locator('#title-error');
    await expect(err).toBeVisible();
    const e = await box(err);
    const t = await box(page.locator('#title'));
    expect(e.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
  });

  test('AC-BAROAP-08 book text sizes on a phone', async ({ page }) => {
    await loadBook(page);
    const t = await smallText(page);
    expect(t.small).toEqual([]);
    expect(t.body).toBe('15px');
  });
});

test.describe('book at 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-BAROAP-04 book form grid unchanged at 768', async ({ page }) => {
    await loadBook(page);
    const top = async (id: string) => (await box(page.locator(`#${id}`))).y;
    expect(Math.abs((await top('room_id')) - (await top('date')))).toBeLessThanOrEqual(1);
    expect(Math.abs((await top('start_time')) - (await top('end_time')))).toBeLessThanOrEqual(1);
    expect(Math.abs((await top('room_id')) - (await top('start_time')))).toBeGreaterThan(1);
  });
});

test.describe('my bookings on a phone 390', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('AC-MBOAP-01 my bookings has no sideways page scroll at 390 and 360', async ({ page }) => {
    await loadMine(page);
    expect(await noSideScroll(page)).toBe(true);
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await noSideScroll(page)).toBe(true);
  });

  test('AC-MBOAP-02 my bookings tap targets are at least 44px', async ({ page }) => {
    await loadMine(page);
    expect(await shortTargets(page)).toEqual([]);
  });

  test('AC-MBOAP-03 my bookings ends with 80px of space', async ({ page }) => {
    await loadMine(page);
    expect(await bottomSpace(page)).toBeGreaterThanOrEqual(80);
  });

  test('AC-MBOAP-05 tabs are equal and fill the row', async ({ page }) => {
    await loadMine(page);
    const tabs = page.locator('.mb-tab');
    const a = await box(tabs.nth(0));
    const b = await box(tabs.nth(1));
    expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1);
    const row = await box(page.locator('.mb-tabs'));
    const header = await box(page.locator('.mb-header'));
    expect(Math.abs(row.width - header.width)).toBeLessThanOrEqual(1);
    const fill = await page.locator('.mb-tabs').evaluate((el) => {
      const s = getComputedStyle(el);
      const gap = parseFloat(s.columnGap) || 0;
      return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - gap;
    });
    expect(Math.abs(a.width + b.width - fill)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-06 booking card is as wide as the list', async ({ page }) => {
    await loadMine(page);
    const r = await box(page.locator('.mb-row').first());
    const l = await box(page.locator('.mb-list'));
    expect(Math.abs(r.width - l.width)).toBeLessThanOrEqual(1);
  });

  test('AC-MBOAP-07 Cancel is last and full card width', async ({ page }) => {
    await loadMine(page);
    const row = page.locator('.mb-row').first();
    const cancel = row.locator('.mb-cancel').first();
    const isLast = await row.evaluate((el) => (el.lastElementChild as HTMLElement).classList.contains('mb-cancel'));
    expect(isLast).toBe(true);
    const inner = await row.evaluate((el) => {
      const s = getComputedStyle(el);
      return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    });
    const c = await box(cancel);
    expect(Math.abs(c.width - inner)).toBeLessThanOrEqual(1);
    const info = await box(row.locator('.mb-info'));
    expect(c.y).toBeGreaterThanOrEqual(info.y + info.height - 1);
  });

  test('AC-MBOAP-08 my bookings text sizes on a phone', async ({ page }) => {
    await loadMine(page);
    const t = await smallText(page);
    expect(t.small).toEqual([]);
    expect(t.body).toBe('15px');
  });
});

test.describe('my bookings at 768', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('AC-MBOAP-04 tabs keep natural width at 768', async ({ page }) => {
    await loadMine(page);
    const a = await box(page.locator('.mb-tab').nth(0));
    const b = await box(page.locator('.mb-tab').nth(1));
    expect(Math.abs(a.width - b.width)).toBeGreaterThan(1);
    const row = await box(page.locator('.mb-tabs'));
    const header = await box(page.locator('.mb-header'));
    expect(row.width).toBeLessThan(header.width);
  });
});

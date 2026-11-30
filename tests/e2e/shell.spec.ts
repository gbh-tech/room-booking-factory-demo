import { expect, test } from '@playwright/test';

const PAGES = [
  { hash: '#/rooms', title: 'Rooms' },
  { hash: '#/schedule', title: 'Schedule' },
  { hash: '#/book?room=1&date=2026-12-01&start=10:00', title: 'Book a room' },
  { hash: '#/my-bookings', title: 'My bookings' },
];

for (const width of [1440, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('AC-NWTSH-01 header is shown on every route', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(`/${p.hash}`);
        await expect(page.getByRole('heading', { level: 1, name: p.title })).toBeVisible();
        const header = page.locator('header.app-header');
        await expect(header.locator('svg').first()).toBeVisible();
        await expect(header.locator('.brand')).toHaveText('Rooms');
        const nav = page.getByRole('navigation', { name: 'Main' });
        for (const name of ['Rooms', 'Schedule', 'My bookings']) {
          await expect(nav.getByRole('link', { name })).toBeVisible();
        }
        await expect(header.getByRole('link', { name: 'Book a room' })).toBeVisible();
      }
    });

    test('AC-NWTSH-02 current page is marked', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(`/${p.hash}`);
        await expect(page.getByRole('heading', { level: 1, name: p.title })).toBeVisible();
        const current = page.locator('.app-header [aria-current="page"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText(p.title);
      }
    });

    test('AC-NWTSH-06 header wraps at 390px', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(`/${p.hash}`);
        await expect(page.getByRole('heading', { level: 1, name: p.title })).toBeVisible();
        for (const el of await page.locator('.app-header a').all()) {
          await expect(el).toBeVisible();
          const box = (await el.boundingBox())!;
          expect(box.x + box.width).toBeLessThanOrEqual(width);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(overflow).toBe(false);
      }
    });
  });
}

test('AC-NWTSH-03 every route is reachable from the header', async ({ page }) => {
  await page.goto('/#/rooms');
  const header = page.locator('header.app-header');
  for (const name of ['Schedule', 'My bookings', 'Rooms', 'Book a room']) {
    await header.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  }
});

test.describe('phone tab bar', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('AC-PTBN-01 phone header is one row at most 56px', async ({ page }) => {
    await page.goto('/#/rooms');
    const header = page.locator('header.app-header');
    await expect(header.getByRole('link', { name: 'Book a room' })).toBeVisible();
    const box = (await header.boundingBox())!;
    expect(box.height).toBeLessThanOrEqual(56);
    const brand = (await header.locator('.brand').boundingBox())!;
    const book = (await header.getByRole('link', { name: 'Book a room' }).boundingBox())!;
    expect(brand.x).toBeLessThan(book.x);
    expect(Math.abs(brand.y - book.y)).toBeLessThan(box.height);
    const rest = (await header.locator('.book-rest').boundingBox())!;
    expect(rest.width).toBeLessThanOrEqual(1);
  });

  test('AC-PTBN-02 phone tab bar shows three tabs with icon and label', async ({ page }) => {
    await page.goto('/#/rooms');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const nb = (await nav.boundingBox())!;
    expect(Math.round(nb.y + nb.height)).toBe(800);
    for (const name of ['Rooms', 'Schedule', 'My bookings']) {
      const link = nav.getByRole('link', { name });
      await expect(link).toBeVisible();
      await expect(link.locator('svg')).toBeVisible();
      const b = (await link.boundingBox())!;
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.width).toBeGreaterThanOrEqual(44);
    }
  });

  test('AC-PTBN-03 tab bar switches screens and marks the current tab', async ({ page }) => {
    await page.goto('/#/rooms');
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const name of ['Schedule', 'My bookings']) {
      await nav.getByRole('link', { name }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('.app-header [aria-current="page"]')).toHaveCount(1);
    }
  });

  test('AC-PTBN-04 last room card clears the tab bar', async ({ page }) => {
    await page.goto('/#/rooms');
    await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const nav = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
    const last = (await page.locator('main#page ul > li, main#page article').last().boundingBox())!;
    expect(Math.round(last.y + last.height)).toBeLessThanOrEqual(Math.round(nav.y));
  });

  test('AC-PTBN-05 book screen keeps the tab bar with no current tab', async ({ page }) => {
    await page.goto('/#/book');
    await expect(page.getByRole('heading', { level: 1, name: 'Book a room' })).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav).toBeVisible();
    await expect(nav.locator('[aria-current]')).toHaveCount(0);
    await expect(page.locator('header.app-header').getByRole('link', { name: 'Book a room' })).toHaveAttribute('aria-current', 'page');
  });
});

for (const width of [768, 1440]) {
  test(`AC-PTBN-06 header links stay in the header at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#/rooms');
    const header = page.locator('header.app-header');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const hb = (await header.boundingBox())!;
    for (const name of ['Rooms', 'Schedule', 'My bookings']) {
      const link = nav.getByRole('link', { name });
      await expect(link).toBeVisible();
      await expect(link.locator('svg')).toBeHidden();
      const b = (await link.boundingBox())!;
      expect(b.y + b.height).toBeLessThanOrEqual(hb.y + hb.height);
    }
    await expect(header.getByRole('link', { name: 'Book a room' })).toHaveText('Book a room');
  });
}

test('AC-NWTSH-04 root redirects to rooms', async ({ page }) => {
  for (const url of ['/', '/#/', '/#', '/#/nowhere']) {
    await page.goto(url);
    await expect(page).toHaveURL(/#\/rooms$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
  }
});

test('AC-NWTSH-08 fonts are self-hosted', async ({ page }) => {
  const origin = new URL(page.url() === 'about:blank' ? 'http://127.0.0.1:4173' : page.url()).origin;
  const external: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) external.push(r.url());
  });
  await page.goto('/#/rooms');
  await expect(page.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => ({
    h1: getComputedStyle(document.querySelector('h1')!).fontFamily,
    body: getComputedStyle(document.body).fontFamily,
    loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')),
  }));
  expect(fonts.h1).toContain('Space Grotesk');
  expect(fonts.body).toContain('Inter');
  expect(fonts.loaded).toEqual(expect.arrayContaining(['Space Grotesk', 'Inter']));
  expect(external).toEqual([]);
});

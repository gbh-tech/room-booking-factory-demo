import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  { hash: '#/rooms', title: 'Rooms' },
  { hash: '#/schedule', title: 'Schedule' },
  { hash: '#/book', title: 'Book a room' },
  { hash: '#/my-bookings', title: 'My bookings' },
];

async function bodyColours(page: Page, hash: string, title: string) {
  await page.goto(`/${hash}`);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  return page.evaluate(() => {
    const s = getComputedStyle(document.body);
    return { background: s.backgroundColor, color: s.color };
  });
}

const VIEWPORTS = [
  { width: 1440, height: 900, dark: 'AC-FTDCS-01', light: 'AC-FTDCS-03' },
  { width: 390, height: 844, dark: 'AC-FTDCS-02', light: 'AC-FTDCS-03' },
];

for (const vp of VIEWPORTS) {
  const viewport = { width: vp.width, height: vp.height };

  test.describe(`dark at ${vp.width}`, () => {
    test.use({ viewport, colorScheme: 'dark' });
    for (const { hash, title } of PAGES) {
      test(`${vp.dark} dark ${title} at ${vp.width}`, async ({ page }) => {
        expect(await bodyColours(page, hash, title)).toEqual({
          background: 'rgb(15, 15, 17)',
          color: 'rgb(244, 244, 245)',
        });
      });
    }
  });

  test.describe(`light at ${vp.width}`, () => {
    test.use({ viewport, colorScheme: 'light' });
    for (const { hash, title } of PAGES) {
      test(`${vp.light} light ${title} at ${vp.width}`, async ({ page }) => {
        expect(await bodyColours(page, hash, title)).toEqual({
          background: 'rgb(247, 247, 248)',
          color: 'rgb(24, 24, 27)',
        });
      });
    }
  });
}

test.describe('built-in controls', () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });

  test('AC-FTDCS-04 root color-scheme includes dark on Book', async ({ page }) => {
    await page.goto('/#/book');
    await expect(page.getByRole('heading', { level: 1, name: 'Book a room' })).toBeVisible();
    const scheme = await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    expect(scheme).toContain('dark');
  });
});

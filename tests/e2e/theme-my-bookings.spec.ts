import { expect, test, type Page } from "@playwright/test";
import { colours, contrast } from "./helpers/theme";

async function open(page: Page) {
  await page.goto("/#/my-bookings");
  await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
  await expect(page.locator(".mb-row").first()).toBeVisible();
}

test.describe("My bookings in dark", () => {
  test.use({ colorScheme: "dark", viewport: { width: 1440, height: 900 } });

  test("AC-MBSID-01 dark tab bar", async ({ page }) => {
    await open(page);
    expect((await colours(page.locator(".mb-tabs"))).background).toBe("rgb(31, 31, 35)");
  });

  test("AC-MBSID-02 dark selected tab", async ({ page }) => {
    await open(page);
    const tab = await colours(page.getByRole("tab", { name: "Upcoming" }));
    expect(tab.background).toBe("rgb(63, 63, 70)");
    expect(tab.color).toBe("rgb(244, 244, 245)");
  });

  test("AC-MBSID-03 dark booking rows", async ({ page }) => {
    await open(page);
    const rows = page.locator(".mb-row");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      expect((await colours(rows.nth(i))).background).toBe("rgb(24, 24, 27)");
    }
  });

  test("AC-MBSID-04 dark date badge", async ({ page }) => {
    await open(page);
    const date = await colours(page.locator(".mb-date").first());
    expect(date.background).toBe("rgb(23, 37, 84)");
    expect(date.color).toBe("rgb(147, 197, 253)");
  });

  test("AC-MBSID-05 dark cancel text", async ({ page }) => {
    await open(page);
    expect((await colours(page.locator(".mb-cancel").first())).color).toBe("rgb(252, 165, 165)");
  });

  test("AC-MBSID-06 dark my bookings pairs reach 4.5:1", async ({ page }) => {
    await open(page);
    const tab = await colours(page.getByRole("tab", { name: "Upcoming" }));
    const date = await colours(page.locator(".mb-date").first());
    const cancel = await colours(page.locator(".mb-cancel").first());
    expect(contrast(tab.color, tab.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(date.color, date.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(cancel.color, cancel.background)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe("My bookings in light", () => {
  test.use({ colorScheme: "light", viewport: { width: 1440, height: 900 } });

  test("AC-MBSID-07 light selected tab unchanged", async ({ page }) => {
    await open(page);
    expect((await colours(page.getByRole("tab", { name: "Upcoming" }))).background).toBe("rgb(255, 255, 255)");
  });
});

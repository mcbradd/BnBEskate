import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function scan(page: Page) {
  const report = await new AxeBuilder({ page }).analyze();
  expect(
    report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  expect(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBe(true);
}
for (const width of [320, 1440]) {
  test.describe(`shop ${width}`, () => {
    test.use({
      viewport: { width, height: width === 320 ? 640 : 900 },
      reducedMotion: "reduce",
    });
    test("campaigns, keyboard and mixed inquiry", async ({ page }) => {
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", { value: undefined }),
      );
      await page.goto("./#dirt");
      await expect(page.locator("h1")).toContainText("Cut through");
      expect(await page.evaluate(() => scrollY)).toBe(0);
      await expect(page.locator(".scene")).toHaveAttribute("src", /dirt.webp/);
      await page.locator("#mode-race").click();
      await expect(page.locator("#from")).toContainText("$3,200");
      await page.locator("#mode-dirt").click();
      const build = page.locator("#build");
      await build.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#title")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.locator("#close")).toBeFocused();
      await page.locator("form button").focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(() => !!document.activeElement?.closest("dialog")),
      ).toBe(true);
      await page.keyboard.press("Escape");
      await expect(build).toBeFocused();
      await build.click();
      await page.getByLabel("Loose trails").check();
      await page.getByLabel(/1,200 Wh/).check();
      await page.getByLabel(/Color match/).check();
      await expect(page.locator("#total")).toHaveText("$4,180");
      await scan(page);
      await page.screenshot({ path: `test-results/builder${width}.png` });
      await page.locator("form button").first().click();
      await expect(page.locator(".line")).toContainText("Loose trails");
      await scan(page);
      await page.locator(".extra").click();
      await page.locator(".card").last().click();
      await page.locator("form button").click();
      await expect(page.getByRole("alert")).toContainText("Choose a size");
      await expect(page.locator("input").first()).toBeFocused();
      await scan(page);
      await page.getByRole("radio", { name: "XL", exact: true }).check();
      await page.locator("form button").click();
      await page.reload();
      await expect(page.locator("#count")).toHaveText("2");
      await page.locator("#bag").click();
      await expect(page.locator("dialog .row")).toContainText("$4,268");
      await page.locator("#next").click();
      await scan(page);
      await page.locator("#change").click();
      await page.locator("#next").click();
      await page.locator("#next").click();
      await expect(page.locator("#count")).toHaveText("0");
      await expect(page.locator("dialog")).toContainText("No order");
      await page.locator("#copy").click();
      await expect(page.locator("textarea")).toHaveValue(
        /Loose trails.*spare tubes.*Hoodie.*XL.*4,268/s,
      );
      await expect(page.locator("dialog a.action")).toHaveAttribute(
        "href",
        "https://www.bnbeskate.com/contact",
      );
      await scan(page);
    });
    test("cancel, edit, merge and remove", async ({ page }) => {
      await page.goto("./#race");
      await page.locator("#build").click();
      await expect(page.locator("#title")).toHaveText("Apex R");
      await page.locator("form button").click();
      await page.locator("[data-plus]").click();
      await page.locator("#back").click();
      await page.locator(".card").first().click();
      await page.getByLabel("Long straights").check();
      await page.locator("form button").click();
      await expect(page.locator(".line")).toHaveCount(2);
      await page.locator("[data-edit]").first().click();
      await page.getByLabel("Long straights").check();
      await page.locator("#cancel").click();
      await expect(page.locator(".line").first()).toContainText(
        "Technical corners",
      );
      await page.locator("[data-edit]").first().click();
      await page.getByLabel("Long straights").check();
      await page.locator("form button").first().click();
      await expect(page.locator(".line")).toHaveCount(1);
      await expect(page.locator(".line")).toContainText("$9,600");
      await page.locator("[data-minus]").click();
      await expect(page.locator(".line")).toContainText("$6,400");
      await page.locator("[data-remove]").click();
      await expect(page.locator("dialog")).toContainText("empty");
      await expect(page.locator("#next")).toHaveCount(0);
    });
    test("standalone apparel, invalid storage and copy", async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.addInitScript(() =>
        localStorage.setItem("bnb-bag-v1", '[{"id":0,"choices":[99],"qty":1}]'),
      );
      await page.goto("./#apparel");
      await expect(page.locator("#count")).toHaveText("0");
      await page.locator("[data-product='2']").click();
      await page.getByRole("radio", { name: "M", exact: true }).check();
      await page.locator("form button").click();
      await page.locator("#copy").click();
      await expect(page.locator("#feedback")).toContainText("Copied");
      expect(
        await page.evaluate(() => navigator.clipboard.readText()),
      ).toContain("Crew Tee");
      await page.locator("#next").click();
      await expect(page.locator("dialog .row")).toContainText("$42");
      await page.locator("#next").click();
      await expect(page.locator("#title")).toHaveText("Demo complete");
    });
    test("storage disabled", async ({ page }) => {
      await page.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new Error("unavailable");
          },
        }),
      );
      await page.goto("./");
      await page.locator("#build").click();
      await page.locator("form button").click();
      await expect(page.locator("dialog")).toContainText("Storage unavailable");
    });
  });
}

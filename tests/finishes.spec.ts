import { devices, expect, test } from "@playwright/test";
import { colors, finishNames } from "../src/features/catalog/products";

const { defaultBrowserType: _, ...phone } = devices["iPhone 17 Pro Max"];
test.use({ ...phone, reducedMotion: "reduce" });

for (const fallback of [false, true]) {
  test(`paint six parts of both boards on a phone with ${fallback ? "still views" : "WebGL"}`, async ({
    page,
  }) => {
    test.setTimeout(100000);
    if (fallback)
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
          value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
            return type === "webgl2"
              ? null
              : Reflect.apply(original, this, [type, ...args]);
          },
        });
      });
    await page.goto("./");
    const parts = page.locator("[data-part]");
    const price = page.locator(".return-build");
    const image = page.locator(
      fallback ? ".studio .photo" : ".studio > canvas",
    );
    const reset = page.getByLabel("Reset this part");
    for (const id of [0, 1]) {
      await page.locator(id ? "#mode-dirt" : "#mode-race").tap();
      await page.locator("#inspect").tap();
      await expect(page.locator(".explorer")).toHaveAttribute(
        "data-state",
        fallback ? "static" : "ready",
        { timeout: 20000 },
      );
      await expect(price).toBeInViewport();
      const base = id ? "$3,600" : "$3,200";
      const custom = id ? "$3,780" : "$3,380";
      await expect(price).toContainText(base);
      for (const [i, name] of finishNames.entries()) {
        await parts.nth(i).tap();
        await expect(page.locator("#part-name")).toHaveText(name);
        await expect(reset).toBeChecked();
        // Allow each still to decode before comparing the same camera angle.
        if (fallback)
          await image.evaluate(async (el) => {
            const img = new Image();
            img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
            await img.decode();
          });
        const before = await image.screenshot({ scale: "css" });
        const color = colors[(i + 1) % colors.length].name;
        const radio = page.getByLabel(color, { exact: true });
        await expect(radio).toBeInViewport({ ratio: 0.98 });
        await radio.tap();
        await expect(radio).toBeChecked();
        await expect(parts.nth(i)).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("#accent")).toHaveText(color);
        await expect(price).toContainText(custom);
        if (fallback) await expect(image.locator("canvas")).toBeVisible();
        const after = await image.screenshot({ scale: "css" });
        expect(after.equals(before), `${name} should visibly change`).toBe(
          false,
        );
        if (i === 0) {
          await reset.tap();
          await expect(price).toContainText(base);
          expect(
            (await image.screenshot({ scale: "css" })).equals(before),
          ).toBe(true);
          await radio.tap();
        }
      }
      await price.tap();
      await expect(page.locator("#total")).toHaveText(custom);
      await expect(page.getByLabel(/Color match/)).toBeChecked();
      await parts.nth(1).tap();
      await expect(page.getByLabel("Volt yellow")).toBeChecked();
      await page.locator(".buy button").tap();
      await page.reload();
      await page.locator("#bag").tap();
      const item = page.locator(".line").nth(id);
      for (const [i, name] of finishNames.entries()) {
        await expect(item).toContainText(
          `${name} — ${colors[(i + 1) % colors.length].name}`,
        );
      }
      await item.getByText("Edit").tap();
      await parts.nth(5).tap();
      await expect(page.getByLabel("Signal red")).toBeChecked();
      await page.locator("#match-all").tap();
      await parts.nth(0).tap();
      await expect(page.getByLabel("Signal red")).toBeChecked();
      await expect(page.locator("#total")).toHaveText(custom);
      await page.getByLabel("Standard", { exact: true }).check();
      await expect(reset).toBeChecked();
      await expect(page.locator("#total")).toHaveText(base);
      await page.locator("#cancel").tap();
      await expect(item).toContainText("Wheel rims — Volt yellow");
      await page.locator("#back").tap();
    }
    expect(await page.pageErrors()).toEqual([]);
  });
}
test("one-color bags migrate and keep distinct and matching combinations", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => {
    localStorage.setItem(
      "bnb-bag-v1",
      JSON.stringify([
        { id: 0, choices: [0, 0, 1], qty: 1, accent: 1 },
        { id: 0, choices: [0, 0, 1], qty: 1, paint: [1, 1, 1, 1, 1, 1] },
        { id: 0, choices: [0, 0, 1], qty: 1, paint: [1, -1, -1, -1, -1, -1] },
      ]),
    );
  });
  await page.reload();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.locator("#bag").tap();
  await expect(page.locator(".line")).toHaveCount(2);
  await expect(page.locator(".line").first()).toContainText("Apex R × 2");
  await page.locator("#copy").tap();
  await expect(page.locator("textarea")).toHaveValue(
    /All parts — Glacier blue.*Deck — Glacier blue.*10,140/s,
  );
  await page.locator("[data-edit]").last().tap();
  await page.locator("#match-all").tap();
  await page.locator(".buy button").tap();
  await expect(page.locator(".line")).toHaveCount(1);
  await expect(page.locator(".line")).toContainText("Apex R × 3");
});

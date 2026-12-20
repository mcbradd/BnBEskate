import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`inspect and configure the ${width}px model`, async ({ page }) => {
    test.setTimeout(60000);
    const dirt = width === 390;
    const epoch = new Date("2026-12-19T09:00:00Z");
    await page.clock.install({ time: epoch });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: dirt ? 844 : 900 });
    await page.goto(dirt ? "./#dirt" : "./#race");
    const studio = page.locator(".studio");
    const canvas = studio.locator("canvas");
    const current = page.locator("[data-part][aria-pressed=true]");
    const stage = page.locator(".explorer");
    await page.locator("#inspect").click();
    await expect(stage).toHaveAttribute("data-state", "ready", {
      timeout: 15000,
    });
    await expect(current).toHaveText("Wheels");
    await expect(page.locator(".telemetry")).toContainText(dirt ? "8″" : "6″");
    await expect(canvas).toHaveAttribute("data-mode", "solid");
    // Inspect the actual in-flight render, even on software WebGL where
    // Playwright can miss the entire scan between two polling attempts.
    await page.clock.pauseAt(new Date(epoch.getTime() + 120000));
    await page.locator(".step button").last().click();
    await page.clock.fastForward(330);
    await expect(current).toHaveText("Trucks");
    await expect(canvas).toHaveAttribute("data-mode", "scan");
    const projection = await canvas.screenshot();
    await page.getByRole("button", { name: "Drive", exact: true }).click();
    await page.clock.fastForward(380);
    await expect(canvas).toHaveAttribute("data-mode", "scan");
    expect((await canvas.screenshot()).equals(projection)).toBe(false);
    await page.clock.fastForward(600);
    await expect(canvas).toHaveAttribute("data-mode", "solid");
    await page.clock.resume();
    await expect(page.locator(".telemetry")).toContainText(
      dirt ? "gear drive" : "belt drive",
    );
    await page.screenshot({ path: `test-results/drive${width}.png` });
    const drive = await canvas.screenshot();
    // Distinct camera frames, not just changes to the captions.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const part of ["Battery", "Motors", "Overview"]) {
      await page.getByRole("button", { name: part, exact: true }).click();
      await expect(canvas).toHaveAttribute("data-mode", "solid");
      expect((await canvas.screenshot()).equals(drive)).toBe(false);
    }
    const original = await canvas.screenshot();
    await canvas.press("ArrowRight");
    expect((await canvas.screenshot()).equals(original)).toBe(false);
    await canvas.press("Home");
    if (!dirt) {
      const bounds = await canvas.boundingBox();
      if (!bounds) throw new Error("Missing board canvas");
      await page.mouse.move(
        bounds.x + bounds.width * 0.5,
        bounds.y + bounds.height * 0.5,
      );
      await expect(page.locator(".probe")).toHaveText("deck");
      await page.mouse.down();
      await page.mouse.move(
        bounds.x + bounds.width * 0.65,
        bounds.y + bounds.height * 0.55,
        { steps: 6 },
      );
      await page.mouse.up();
      expect((await canvas.screenshot()).equals(original)).toBe(false);
      await canvas.press("Home");
    }
    await page.locator(".tour").click();
    await expect(current).toHaveText("Wheels");
    await expect(page.locator(".tour")).toHaveText("Pause tour");
    await page.locator(".tour").click();
    await expect(page.locator(".tour")).toHaveText("Play tour");
    const report = await new AxeBuilder({ page }).analyze();
    expect(
      report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
    if (dirt) await page.locator(".return-build").click();
    await expect(page.locator(".buy small")).toBeInViewport();
    await expect(page.locator("#total")).toBeInViewport();
    await page.getByLabel(/1,200 Wh/).check();
    await expect(page.locator(".telemetry")).toContainText("1,200 Wh pack");
    await page.getByLabel(/Color match/).check();
    const chip = page.getByLabel("Glacier blue");
    await expect(chip).toBeInViewport({ ratio: 0.98 });
    await chip.check();
    await expect(page.locator("#accent")).toHaveText("Glacier blue");
    await expect(page.locator("#total")).toHaveText(dirt ? "$4,180" : "$3,780");
    await page.locator(".buy button").click();
    await page.reload();
    await page.locator("#bag").click();
    await expect(page.locator(".line")).toContainText("Glacier blue");
    await page.locator("[data-edit]").click();
    await expect(chip).toBeChecked();
    await page.getByLabel("Violet").check();
    await page.locator(".buy button").click();
    await expect(page.locator(".line")).toContainText("Violet");
    expect(errors).toEqual([]);
  });
}

test("no WebGL still allows component inspection and shopping", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, name: string, ...args: unknown[]) {
        return name === "webgl2"
          ? null
          : Reflect.apply(original, this, [name, ...args]);
      },
    });
  });
  await page.goto("./");
  for (const id of [0, 1]) {
    const firstImage = page.waitForResponse((r) =>
      r.url().endsWith(`views/${id}-0.webp`),
    );
    await page.locator(`[data-product="${id}"]`).click();
    expect((await firstImage).ok()).toBe(true);
    await expect(page.locator(".explorer")).toHaveAttribute(
      "data-state",
      "static",
    );
    await expect(page.locator(".zoom")).toBeHidden();
    for (let i = 1; i < 6; i++) {
      const response = page.waitForResponse((r) =>
        r.url().endsWith(`views/${id}-${i}.webp`),
      );
      await page.locator(`[data-part="${i}"]`).click();
      expect((await response).ok()).toBe(true);
    }
    await page.locator(".buy button").click();
    await page.locator("#back").click();
  }
  await expect(page.locator("#count")).toHaveText("2");
});

test("swipe, compare and rapid campaign reversal", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await page.mouse.move(245, 195);
  await page.mouse.down();
  await page.mouse.move(100, 211);
  await page.mouse.up();
  await expect(page.locator("#build")).toContainText("Ridge X");
  await page.locator("#mode-race").click();
  await page.locator("#mode-dirt").click();
  await expect(page.locator(".outgoing")).toHaveCount(0);
  await expect(page.locator("#from")).toHaveText("From $3,600");
  await page.locator("#specs").click();
  await expect(page.locator("table")).toContainText("Twin gear");
  await expect(page.locator("table")).toContainText("Twin belt");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.locator("#specs").click();
  await expect(page.locator("#comparison")).toBeHidden();
});

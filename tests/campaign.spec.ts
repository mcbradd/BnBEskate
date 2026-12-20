import { devices, expect, type Page, test } from "@playwright/test";

// Keep Chromium in CI and allow the same touch checks with --browser=webkit.
const { defaultBrowserType: _, ...phone } = devices["iPhone 17 Pro Max"];
test.use({ ...phone, reducedMotion: "no-preference" });

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
  const messages = await page.consoleMessages();
  expect(
    messages.filter((m) => m.type() === "error").map((m) => m.text()),
  ).toEqual([]);
});

// Measure the rendered spray independently of the photo and device pixel ratio.
function coverage(page: Page) {
  return page.locator("#spray").evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No particle canvas");
    const { width, height } = canvas;
    const { data } = ctx.getImageData(0, 0, width, height);
    let painted = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] >= 40) painted++;
    return painted / (width * height);
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`phone terrain effects (prefers-reduced-motion: ${reducedMotion})`, async ({
    page,
  }) => {
    const reduced = reducedMotion === "reduce";
    await page.emulateMedia({ reducedMotion });
    const epoch = new Date("2026-12-19T09:00:00Z");
    await page.clock.install({ time: epoch });
    await page.clock.pauseAt(new Date(epoch.getTime() + 60000));
    await page.goto("./");
    await page
      .locator(".scene")
      .evaluate((img: HTMLImageElement) => img.decode());
    await page.clock.fastForward(350);
    expect(await coverage(page)).toBe(0);
    const replay = page.locator("#replay");
    await expect(replay).toBeInViewport();
    const wipe = page.locator(".outgoing");
    async function burst(expected: boolean) {
      // Let the first animation frame establish its time origin before sampling.
      await page.clock.fastForward(32);
      await page.clock.fastForward(460);
      if (expected) expect(await coverage(page)).toBeGreaterThan(0.02);
      else expect(await coverage(page)).toBe(0);
      await page.clock.fastForward(3000);
      expect(await coverage(page)).toBe(0);
    }
    for (const mode of ["race", "dirt"]) {
      const choice = page.locator(`#mode-${mode}`);
      if (mode === "dirt") {
        await choice.tap();
        await expect(wipe).toHaveCount(reduced ? 0 : 1);
        // The terrain change schedules the burst partway through the wipe.
        await page.clock.fastForward(350);
        await burst(!reduced);
        await expect(wipe).toHaveCount(0);
        await expect(page.locator("#build")).toContainText("Ridge X");
      }
      await expect(choice).toHaveAttribute("aria-pressed", "true");
      await expect(replay).toHaveAccessibleName(
        mode === "race" ? /sparks/i : /dirt/i,
      );
      await page.touchscreen.tap(220, 230);
      await burst(!reduced);
      await choice.tap();
      await burst(!reduced);
      await replay.tap();
      await burst(true);
    }
  });
}

test("phone horizontal drags switch terrain and the page still scrolls", async ({
  browserName,
  page,
}) => {
  await page.goto("./");
  await expect(page.locator("#replay")).toBeInViewport();
  const session =
    browserName === "chromium"
      ? await page.context().newCDPSession(page)
      : null;
  async function drag(x: number, y: number, dx: number, dy: number) {
    // WebKit supports native taps, but only Chromium exposes touch drags
    // via CDP. Also exercise the shared pointer path in WebKit.
    if (!session) {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 8 });
      if (Math.abs(dx) > Math.abs(dy))
        await expect(page.locator(".incoming")).toBeVisible();
      else await expect(page.locator(".incoming")).toHaveCount(0);
      await page.mouse.up();
      await expect(page.locator(".incoming")).toHaveCount(0);
      return;
    }
    for (let i = 0; i <= 8; i++) {
      await session.send("Input.dispatchTouchEvent", {
        type: i === 0 ? "touchStart" : "touchMove",
        touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
      });
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      await expect(page.locator(".incoming")).toBeVisible();
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.locator(".incoming")).toHaveCount(0);
  }
  const build = page.locator("#build");
  await drag(300, 260, -160, 8);
  await expect(build).toContainText("Ridge X");
  await drag(100, 260, 160, -8);
  await expect(build).toContainText("Apex R");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await drag(220, 290, 8, -140);
  if (session)
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40);
  await expect(page).toHaveURL(/#race$/);
});

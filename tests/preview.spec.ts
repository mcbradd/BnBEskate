import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [820, 1024],
  [320, 640],
]) {
  test(`preview at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const query = `?check=${Date.now()}`;
    const build = await (await request.get(`build.json${query}`)).json();
    if (process.env.GITHUB_SHA)
      expect(build.commit).toBe(process.env.GITHUB_SHA);
    if (process.env.GITHUB_RUN_NUMBER)
      expect(build.version).toMatch(
        new RegExp(
          `[.]${process.env.GITHUB_RUN_NUMBER}[.]${process.env.GITHUB_RUN_ATTEMPT}$`,
        ),
      );
    await page.goto(`./${query}`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("h1")).toHaveText(/Own the\s*apex/i);
    await expect(
      page.getByRole("link", { name: /visit current site/i }),
    ).toHaveAttribute("href", "https://www.bnbeskate.com/");
    await expect(page.locator("#version")).toHaveText(`v${build.version}`);
    const time = page.locator("time");
    await expect(time).toHaveAttribute("datetime", build.builtAt);
    await expect(time).toHaveText(/E[DS]T$/);
    await expect(time).toBeVisible();
    expect(
      await page
        .locator(".scene")
        .evaluate((e) => (e as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(1200);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect(errors).toEqual([]);
    await expect(page.locator("#crew h2")).toHaveText(
      /Blackshirts\s*& Boards/i,
    );
    expect(
      await page.evaluate(() =>
        parseFloat(
          getComputedStyle(document.querySelector("h1") as HTMLElement)
            .fontSize,
        ),
      ),
    ).toBeGreaterThan(45);
    await page.locator("#crew").scrollIntoViewIfNeeded();
    await page
      .locator("#crew img")
      .evaluate((e) => (e as HTMLImageElement).decode());
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${width}.png`,
      fullPage: true,
    });
    const report = await new AxeBuilder({ page }).analyze();
    expect(
      report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  });
}

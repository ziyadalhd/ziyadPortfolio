import { expect, test } from "@playwright/test";

for (const locale of ["ar", "en"]) {
  test(`${locale}: the journey starts, travels and ends at the twin`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.goto(`/${locale}/preview/space`);
    await expect(page.locator(".voyage-stage")).toHaveAttribute(
      "data-ready",
      "true",
      { timeout: 25_000 },
    );
    await expect(page.locator("[data-stop]")).toHaveCount(8);

    // Nothing from the other pages shows here.
    await expect(page.locator(".site-header, .site-footer")).toHaveCount(0);

    // The helmet opens the bar, and a planet in it flies there.
    const helmet = page.locator(".helmet-button");
    const irtiwa = page.locator('.helmet-worlds a[href="#irtiwa"]');
    await expect(helmet).toHaveAttribute("aria-expanded", "false");
    await helmet.click();
    await irtiwa.click();
    await expect(helmet).toHaveAttribute("aria-expanded", "false");
    await expect(irtiwa).toHaveAttribute("aria-current", "location");
    await expect(page.locator("#irtiwa h2")).toBeInViewport();
    await helmet.click();
    await page.keyboard.press("Escape");
    await expect(helmet).toHaveAttribute("aria-expanded", "false");
    await expect(helmet).toBeFocused();

    await page
      .locator("#twin")
      .evaluate((stop: HTMLElement) =>
        scrollTo({ top: stop.offsetTop, behavior: "instant" }),
      );
    await page.locator("#twin .twin-launcher").click();
    await expect(page.locator("#twin-dialog")).toBeVisible();
    expect(problems).toEqual([]);
  });
}

test("reduced motion still shows the scene and every section", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ar/preview/space");
  await expect(page.locator(".voyage-stage")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 25_000 },
  );
  await expect(page.locator("[data-stop]")).toHaveCount(8);
});

test("the page never scrolls sideways", async ({ page }) => {
  await page.goto("/ar/preview/space");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the astronaut turns to a touch and keeps looking for a moment", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto("/ar/preview/space");
  const stage = page.locator(".voyage-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", {
    timeout: 25_000,
  });
  await page.waitForTimeout(4500);
  const clip = { x: 165, y: 130, width: 60, height: 55 };
  const before = await page.screenshot({ clip });
  await page.touchscreen.tap(15, 420);
  await page.waitForTimeout(1300);
  const after = await page.screenshot({ clip });
  // A turned helmet changes far more than the idle floating does.
  const changed = await page.evaluate(
    async ([a, b]) => {
      const read = async (data: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      };
      const [one, two] = [await read(a), await read(b)];
      return (
        one.filter((v, i) => Math.abs(v - two[i]) > 40).length / one.length
      );
    },
    [before.toString("base64"), after.toString("base64")],
  );
  await context.close();
  expect(changed).toBeGreaterThan(0.12);
});

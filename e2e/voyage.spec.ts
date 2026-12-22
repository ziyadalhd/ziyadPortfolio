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

    const steps = page.locator(".voyage-route a");
    await expect(steps.first()).toHaveAttribute("aria-current", "step");
    await page
      .locator("#irtiwa")
      .evaluate((stop: HTMLElement) =>
        scrollTo({ top: stop.offsetTop, behavior: "instant" }),
      );
    await expect(steps.nth(5)).toHaveAttribute("aria-current", "step");
    await expect(page.locator("#irtiwa h2")).toBeInViewport();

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

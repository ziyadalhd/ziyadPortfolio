import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, locale: string) {
  await page.goto(`/${locale}/preview/space`);
  await expect(page.locator(".space-stage")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 25_000 },
  );
  await expect(page.locator(".space-stage")).toHaveCSS("opacity", "1");
}

/** Anything too wide makes a phone zoom out, so compare with the real screen. */
const sideways = async (page: Page) =>
  (await page.evaluate(() =>
    Math.max(document.documentElement.scrollWidth, innerWidth),
  )) - page.viewportSize()!.width;

for (const [locale, name, orbit] of [
  ["ar", "زياد الحضريتي", "مدار المشاريع"],
  ["en", "Ziyad Alhdriti", "Project Orbit"],
]) {
  test(`${locale}: the first screen shows the name and calls the galaxy`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page, locale);
    await expect(page.locator(".site-header, .site-footer")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText(name);
    await expect(page.locator("h1")).toBeInViewport();

    // The keyboard reaches the galaxy, and its stars write the word.
    const galaxy = page.getByRole("link", { name: orbit });
    await page.keyboard.press("Tab");
    while (!(await galaxy.evaluate((a) => a === document.activeElement)))
      await page.keyboard.press("Tab");
    const word = page.locator(".star-word");
    await expect(word).toHaveCSS("opacity", "1", { timeout: 8000 });
    await expect(word).toHaveText(orbit);

    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

for (const [locale, place, university] of [
  ["ar", "نقطة الانطلاق", "جامعة أم القرى"],
  ["en", "Launch Site", "Umm Al-Qura University"],
]) {
  test(`${locale}: the way down lands on the launch site`, async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const astronaut = page.waitForResponse(/astronaut\.glb/);
    await open(page, locale);
    expect((await astronaut).ok()).toBe(true);
    const words = page.locator(".launch-words");
    await expect(words).toHaveCSS("opacity", "0");

    await page.getByRole("link", { name: place }).click();
    await expect(words).toHaveCSS("opacity", "1", { timeout: 8000 });
    await expect(page.getByRole("heading", { name: place })).toBeInViewport();
    await expect(words).toContainText(university);
    await expect(words).toContainText("3.73");
    await expect(words.locator("p").last()).toBeInViewport({ ratio: 1 });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

for (const [locale, station, board, role, detail, leave] of [
  [
    "ar",
    "محطة الخبرات",
    "ادخل المحطة",
    "متدرب هندسة برمجيات",
    "وثائق المتطلبات",
    "العودة إلى الممر",
  ],
  [
    "en",
    "Experience Station",
    "Board the Station",
    "Software Engineering Intern",
    "requirements (SRS)",
    "Back to the corridor",
  ],
]) {
  test(`${locale}: the station opens, and a screen comes close`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const corridor = page.waitForResponse(/corridor\.glb/);
    await open(page, locale);
    expect((await corridor).ok()).toBe(true);

    await page.locator("#station").evaluate((stop) => stop.scrollIntoView());
    await expect(page.getByRole("heading", { name: station })).toBeInViewport();
    await page.getByRole("link", { name: board }).click();

    const screens = page.locator(".screen");
    await expect(screens).toHaveCount(4);
    await expect(screens.first()).toHaveCSS("opacity", "1", {
      timeout: 12_000,
    });

    // The keyboard walks to a screen, opens it, and steps back.
    const screen = page.getByRole("button", { name: role });
    await page.keyboard.press("Tab");
    await expect(screen).toBeFocused();
    await expect(screen).toBeInViewport({ ratio: 0.9 });
    await page.keyboard.press("Enter");
    const closeup = page.getByRole("dialog", { name: role });
    await expect(closeup).toContainText(detail);
    await expect(closeup.getByRole("button", { name: leave })).toBeInViewport({
      ratio: 1,
    });
    await page.keyboard.press("Escape");
    await expect(closeup).toBeHidden();
    await expect(screen).toBeFocused();

    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

test("reduced motion shows a still scene", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "ar");
  // On phones the galaxy says its name by itself; compare after that.
  if (await page.evaluate(() => !matchMedia("(hover: hover)").matches)) {
    await expect(page.locator(".galaxy")).toHaveAttribute("data-lit", "true");
    await expect(page.locator(".star-word")).toHaveCSS("opacity", "1");
  }
  const before = await page.screenshot();
  await page.waitForTimeout(800);
  expect((await page.screenshot()).equals(before)).toBe(true);
});

test("the words stay without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/ar/preview/space");
  await expect(page.locator("h1")).toBeInViewport();
  await expect(page.locator(".galaxy")).toBeVisible();
  // The experiences become a plain list that still opens.
  await page.locator(".screen").first().click();
  await expect(page.getByRole("dialog")).toContainText("SRS");
});

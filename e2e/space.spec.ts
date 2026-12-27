import { expect, test, type Locator, type Page } from "@playwright/test";

async function open(page: Page, locale: string) {
  await page.goto(locale === "ar" ? "/?lang=ar" : "/");
  await expect(page.locator(".space-stage")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 25_000 },
  );
  await expect(page.locator(".space-stage")).toHaveCSS("opacity", "1");
}

/** Anything too wide makes a phone zoom out, so compare with the real screen. */
const sideways = async (page: Page) =>
  (await page.evaluate(() => {
    const { scrollWidth, scrollLeft } = document.documentElement;
    return Math.max(scrollWidth, innerWidth) + Math.abs(scrollLeft);
  })) - page.viewportSize()!.width;

/** A phone shows the way onward to who waits, and a finger must not hide it. */
const press = async (link: Locator, isMobile: boolean) => {
  await expect(link).toHaveCSS("opacity", "1", { timeout: 12_000 });
  await (isMobile ? link.tap() : link.click());
};

/** Go somewhere at once: phones scroll the journey, not the page. */
const jump = (page: Page, id: string, share = 0, to = id, screens = 0) =>
  page.evaluate(
    ([id, share, to, screens]) => {
      const topOf = (id: string) =>
        id ? document.querySelector<HTMLElement>(id)!.offsetTop : 0;
      const journey = document.querySelector(".journey")!;
      const still = getComputedStyle(journey).overflowY === "auto";
      const way = share * (topOf(to) - topOf(id)) + screens * innerHeight;
      (still ? journey : document.documentElement).scrollTo({
        top: topOf(id) + way,
        behavior: "instant",
      });
    },
    [id, share, to, screens] as const,
  );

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
    const galaxy = page
      .locator(".space-start")
      .getByRole("link", { name: orbit });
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

    await page
      .locator(".space-start")
      .getByRole("link", { name: place })
      .click();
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
    "الخبرات",
    "وثائق المتطلبات",
    "العودة إلى الممر",
  ],
  [
    "en",
    "Experience Station",
    "Board the Station",
    "Experience",
    "SRS documents",
    "Back to the corridor",
  ],
]) {
  test(`${locale}: the station opens, and a screen comes close`, async ({
    page,
    isMobile,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const corridor = page.waitForResponse(/corridor\.glb/);
    await open(page, locale);
    expect((await corridor).ok()).toBe(true);

    await page.locator("#station").evaluate((stop) => stop.scrollIntoView());
    await expect(page.getByRole("heading", { name: station })).toBeInViewport();
    const screens = page.locator(".screen");
    await expect(screens).toHaveCount(4);
    // Stopping just inside the door must not leave the screens empty; a phone
    // is drawn on to the first one.
    await jump(page, "#station", 0.65, "#station-inside");
    await expect(isMobile ? screens.first() : screens.last()).toHaveCSS(
      "opacity",
      "1",
      {
        timeout: 12_000,
      },
    );
    await page.locator("#station").evaluate((stop) => stop.scrollIntoView());
    await press(page.getByRole("link", { name: board }), isMobile);
    await expect(screens.first()).toHaveCSS("opacity", "1", {
      timeout: 12_000,
    });

    // The keyboard walks to a screen, opens it, and steps back.
    const screen = screens.filter({ hasText: role });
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

for (const [locale, orbit, project, problem, back] of [
  ["ar", "مدار المشاريع", "ارتواء", "المشكلة", "العودة إلى المدار"],
  ["en", "Project Orbit", "Irtiwa", "Problem", "Back to Orbit"],
]) {
  test(`${locale}: the galaxy leads to the planets, and one opens`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page, locale);
    // It keeps its name until someone asks for it.
    await page.waitForTimeout(2500);
    await expect(page.locator(".star-word")).toHaveCSS("opacity", "0");
    await page.locator(".galaxy").click();
    await expect(page).toHaveURL(/#project-orbit$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: orbit })).toBeInViewport();

    const planets = page.locator(".planet");
    await expect(planets).toHaveCount(4);
    const planet = page.getByRole("button", { name: project });
    await expect(planet).toHaveCSS("opacity", "1", { timeout: 8000 });
    // Every planet stays on the screen, and is big enough for a finger.
    for (const item of await planets.all()) {
      await expect(item).toBeInViewport({ ratio: 1 });
      expect((await item.boundingBox())!.width).toBeGreaterThan(44);
    }

    // They keep moving slowly, so do not wait for one to stand still.
    const before = (await planet.boundingBox())!;
    await expect
      .poll(async () => (await planet.boundingBox())!.x - before.x)
      .not.toBe(0);
    await planet.click({ force: true });
    const story = page.getByRole("dialog", { name: project });
    await expect(story).toContainText(problem);
    await expect(story.getByRole("listitem").first()).toBeVisible();
    const leave = story.getByRole("button", { name: back });
    await expect(leave).toBeInViewport({ ratio: 1 });
    await leave.click();
    await expect(story).toBeHidden();
    await expect(planet).toBeFocused();

    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

for (const [locale, title, launch, twin] of [
  ["ar", "أرسل إشارة", "نقطة الانطلاق", "اسأل توأمي الرقمي"],
  ["en", "Send a Signal", "Launch Site", "Ask My Digital Twin"],
]) {
  test(`${locale}: the journey ends with ways to answer it`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page, locale);
    await jump(page, "#signal");
    const words = page.locator(".signal-words");
    await expect(words).toHaveCSS("opacity", "1", { timeout: 20_000 });
    await expect(words.getByRole("heading")).toHaveText(title);
    const links = words.getByRole("link");
    await expect(links).toHaveCount(4);
    // Nothing leaves the screen, and no name lies on the words.
    const places = page.locator(".places a");
    for (const item of [...(await links.all()), ...(await places.all())])
      await expect(item).toBeInViewport({ ratio: 1 });
    const boxes = (list: string) =>
      page
        .locator(list)
        .evaluateAll((items) =>
          items.map((item) => item.getBoundingClientRect().toJSON()),
        );
    const lines = await boxes(".signal-words :is(h2, p, li, button)");
    for (const name of await boxes(".places span"))
      for (const line of lines) {
        const across = name.right > line.left && name.left < line.right;
        const down = name.bottom > line.top && name.top < line.bottom;
        expect(across && down).toBe(false);
      }

    await words.getByRole("button", { name: twin }).click();
    const chat = page.locator("#twin-dialog");
    await expect(chat.locator("textarea")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(chat).toBeHidden();

    // The small Earth is the way back to it.
    await places.filter({ hasText: launch }).click();
    await expect(page.locator(".launch-words")).toHaveCSS("opacity", "1", {
      timeout: 20_000,
    });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

test("words wait for the picture after a quick way back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "ar");
  const name = page.locator(".space-sky");
  await jump(page, "#station");
  await expect(page.locator(".outside-words")).toHaveCSS("opacity", "1", {
    timeout: 12_000,
  });
  await jump(page, "");
  // The page is at its top, but the station is still in the picture.
  await expect(name).toHaveCSS("opacity", "0");
  await expect(name).toHaveCSS("opacity", "1", { timeout: 12_000 });
});

test("resting near a stop glides to it, and open space is left alone", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "ar");
  const rest = (screens: number) =>
    jump(page, "#station", 0, "#station", screens);
  /** How many screens the page is from the station. */
  const away = () =>
    page.evaluate(() => {
      const station = document.querySelector("#station")!;
      return -station.getBoundingClientRect().top / innerHeight;
    });
  // On a phone the finger decides: see the test for it below.
  if (!isMobile) {
    await rest(-1.2);
    await page.waitForTimeout(1500);
    expect(await away()).toBeCloseTo(-1.2, 1);
  }
  await rest(-0.5);
  await expect.poll(away, { timeout: 5_000 }).toBeCloseTo(0, 2);
  const words = page.locator(".outside-words");
  await expect(words).toHaveCSS("opacity", "1", { timeout: 12_000 });
  // The words stay in place, and leaving the stop is not a fight.
  const place = await words.boundingBox();
  const aside = isMobile ? 0.1 : 0.2;
  await rest(aside);
  await page.waitForTimeout(1500);
  expect(Math.abs((await away()) - aside)).toBeLessThan(0.02);
  expect((await words.boundingBox())!.y).toBeCloseTo(place!.y, 0);
  await expect(words).toHaveCSS("opacity", "1");
});

test("with less motion the scene moves only with the visitor", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "ar");
  // The browser may redraw a single point; a moving scene never looks the same.
  const alike = async () => {
    const before = await page.screenshot();
    await page.waitForTimeout(800);
    return (await page.screenshot()).equals(before);
  };
  await expect.poll(alike, { timeout: 12_000 }).toBe(true);
  // It once stood still until half way, and looked broken.
  const before = await page.screenshot();
  if (isMobile) await swipe(page, 0.25, 12);
  else await jump(page, "", 0.25, "#launch-site");
  await page.waitForTimeout(800);
  expect((await page.screenshot()).equals(before)).toBe(false);
  if (isMobile)
    await expect(page.locator(".launch-words")).toHaveCSS("opacity", "1");
  else await expect(page.locator(".space-sky")).toHaveCSS("opacity", "0");
});

test("the words stay without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/?lang=ar");
  await expect(page.locator("h1")).toBeInViewport();
  await expect(page.locator(".galaxy")).toBeVisible();
  // The experiences become a plain list that still opens.
  await page.locator(".screen").first().click();
  await expect(page.getByRole("dialog")).toContainText("SRS");
  await page.keyboard.press("Escape");
  // And so do the projects.
  await page.locator(".planet").first().click();
  await expect(page.getByRole("dialog")).toContainText("SwiftUI");
});

test("links to the old trial page lead to the homepage", async ({ page }) => {
  await page.goto("/ar/preview/space#project-orbit");
  await expect(page).toHaveURL(/\/\?lang=ar#project-orbit$/);
  await expect(page.locator(".orbit-words h2")).toBeInViewport();
});

test("the homepage keeps its black bar in either theme", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("ziyad-spec-theme", "light"),
  );
  await page.goto("/");
  const bar = page.locator('meta[name="theme-color"]');
  await expect(bar).toHaveCount(1);
  await expect(bar).toHaveAttribute("content", "#000000");
  const share = page.locator('meta[property="og:image"]');
  const image = new URL((await share.getAttribute("content"))!);
  expect((await page.request.get(image.pathname)).status()).toBe(200);
});

test("the site opens in English, and the button turns it Arabic and back", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.locator(".space-language").click();
  await expect(page).toHaveURL(/:\d+\/\?lang=ar$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.locator(".space-language").click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(errors).toEqual([]);
});

/**
 * Playwright has no swipe, so move a finger by hand, in parts of a screen.
 * Returns where the page comes to rest and its longest pause on the way.
 */
const swipe = (page: Page, reach: number, frames: number) =>
  page.evaluate(
    async ([reach, frames]) => {
      const journey = document.querySelector(".journey")!;
      const touch = (type: string, clientY?: number) =>
        journey.dispatchEvent(
          Object.assign(new Event(type, { bubbles: true }), {
            touches: clientY === undefined ? [] : [{ clientY }],
          }),
        );
      const frame = () => new Promise(requestAnimationFrame);
      touch("touchstart", 400);
      for (let i = 1; i <= frames; i++) {
        await frame();
        touch("touchmove", 400 - (reach * innerHeight * i) / frames);
        // A thumb holds the side of the phone, and the view must not lean.
        journey.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            pointerType: "touch",
            clientX: innerWidth * 0.95,
          }),
        );
      }
      touch("touchend");
      const trail: number[] = [];
      while (trail.length < 40 || trail.at(-1) !== trail.at(-30)) {
        await frame();
        trail.push(journey.scrollTop);
      }
      const end = trail.at(-1)!;
      // It may slow down softly, but not stop and set off again.
      const steps = trail.slice(1).map((at, i) => Math.abs(at - trail[i]));
      const flight = steps.filter((_, i) => Math.abs(trail[i] - end) > 40);
      return { end: end / innerHeight, slowest: Math.min(...flight) };
    },
    [reach, frames] as const,
  );
test("on a phone the finger leads, and a stop draws the visitor in gently", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Only a thumb swipes.");
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "en");
  await expect(page.locator(".swipe")).toBeInViewport({ ratio: 1 });

  const next = page.locator('.onward a[data-on="true"]');
  const trail = page.locator(".trail");
  await expect(trail).toHaveCSS("opacity", "0");

  // Slow: the visitor stays where they left off, and still knows the way.
  expect((await swipe(page, 0.4, 60)).end).toBeLessThan(0.8);
  // A light climbed at the side, then left; the button is for who waits.
  await expect(trail.locator("b")).toHaveText("Launch Site");
  await expect(trail).toHaveCSS("opacity", "1");
  await expect(next).toHaveCSS("opacity", "0");
  await expect(trail).toHaveCSS("opacity", "0");
  await expect(next).toHaveCSS("opacity", "1", { timeout: 8000 });
  await expect(next).toHaveText("Next:Launch Site");
  await expect(next).toBeInViewport({ ratio: 1 });
  expect((await swipe(page, -0.4, 60)).end).toBeLessThan(0.2);

  // One light flick crosses the way to the stop, and a hard one ends there too.
  expect((await swipe(page, 0.25, 12)).end).toBeCloseTo(1.2, 1);
  expect((await swipe(page, -0.25, 12)).end).toBeCloseTo(0, 1);
  const { end, slowest } = await swipe(page, 0.6, 6);
  expect(end).toBeCloseTo(1.2, 1);
  expect(slowest).toBeGreaterThan(0.5);
  await expect(page.locator(".launch-words")).toHaveCSS("opacity", "1", {
    timeout: 8000,
  });
  await expect(next).toHaveText("Next:Experience Station");
  await press(next, isMobile);
  await expect(page.locator(".outside-words")).toHaveCSS("opacity", "1", {
    timeout: 8000,
  });
  await expect(next).toHaveText("Board the Station");
});

test("on a phone the station shows one whole screen at a time", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "A wide screen shows the whole corridor.");
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "en");
  await page.locator("#station-inside").evaluate((at) => at.scrollIntoView());
  const next = page.locator('.onward a[data-on="true"]');
  const alone = async (index: number, onward: string) => {
    for (const [i, screen] of (await page.locator(".screen").all()).entries())
      await expect(screen).toHaveCSS("opacity", i === index ? "1" : "0", {
        timeout: 12_000,
      });
    await expect(page.locator(".screen").nth(index)).toBeInViewport({
      ratio: 1,
    });
    await expect(next).toHaveText(`Next:${onward}`);
  };

  await alone(0, "Study and Training");
  // Even a slow finger that lets go half way ends at a screen.
  await swipe(page, 0.2, 40);
  await alone(1, "Certificates");
  await page.locator(".screen").nth(1).tap();
  const study = page.getByRole("dialog", { name: "Study and Training" });
  await expect(study).toBeVisible();
  await study.getByRole("button").tap();
  await expect(study).toBeHidden();
  await swipe(page, -0.2, 40);
  await alone(0, "Study and Training");
  await press(next, isMobile);
  await alone(1, "Certificates");
  await press(next, isMobile);
  await alone(2, "Skills");
  await swipe(page, 0.4, 6);
  await alone(3, "Project Orbit");

  // Chosen while passing by, a screen still waits behind its words.
  await page.evaluate(() => {
    const move = { top: innerHeight * 0.06, behavior: "instant" } as const;
    document.querySelector(".journey")!.scrollBy(move);
    document.querySelectorAll<HTMLElement>(".screen")[3].click();
  });
  await expect(page.getByRole("dialog", { name: "Skills" })).toBeVisible();
  await page.waitForTimeout(1500);
  const past = await page
    .locator("#skills")
    .evaluate((at) => at.getBoundingClientRect().top);
  expect(Math.abs(past)).toBeLessThan(2);
});

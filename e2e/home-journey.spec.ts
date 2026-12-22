import { expect, test } from "@playwright/test";

test("the homepage uses the approved opening and four stacked projects", async ({
  page,
}) => {
  for (const locale of ["ar", "en"]) {
    await page.goto(`/${locale}`);
    await expect(page.locator(".intro-study h1")).not.toBeEmpty();
    await expect(page.locator(".intro-study-tagline")).toBeVisible();
    await expect(page.locator(".intro-study-cta")).toHaveAttribute(
      "href",
      /wa.me/,
    );
    await expect(page.locator(".hero-scroll")).toHaveCount(0);
    await expect(page.locator("#s4 .stack-study-card")).toHaveCount(4);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test("removed diagrams stay absent; experience and tools are readable text", async ({
  page,
}) => {
  for (const [locale, organization] of [
    ["ar", "أمانة العاصمة المقدسة"],
    ["en", "Holy Makkah Municipality"],
  ]) {
    await page.goto(`/${locale}`);
    await expect(page.locator(".workflow-preview")).toHaveCount(0);
    await expect(page.locator('a[href*="/diagrams/"]')).toHaveCount(0);
    await expect(page.locator(".journey-entry")).toHaveCount(2);
    await expect(
      page.getByRole("heading", { name: organization, exact: true }),
    ).toBeVisible();
    for (const logo of await page.locator(".organization-logo").all()) {
      const tile = (await logo.boundingBox())!;
      const image = (await logo.locator("img").boundingBox())!;
      expect(image.height).toBeLessThan(tile.height);
    }
    await expect(
      page.locator(".tool-list").getByText("TypeScript", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test("the intro groups contact and AI actions and the footer has standard navigation", async ({
  page,
}) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of ["ar", "en"]) {
      await page.goto(`/${locale}`);
      await expect(
        page.locator(".intro-study-contact-line .twin-launcher"),
      ).toHaveCount(1);
      await expect(page.locator(".journey-intro .section-kicker")).toHaveCount(
        0,
      );
      await expect(page.locator(".site-wordmark .wordmark-detail")).toHaveCount(
        0,
      );
      await expect(page.locator(".twin-launcher")).toHaveCSS(
        "position",
        "static",
      );
      const footer = page.locator(".site-footer");
      await footer.scrollIntoViewIfNeeded();
      await expect(footer.locator(".footer-navigation a")).toHaveCount(3);
      await expect(footer.locator(".footer-main")).toHaveCSS("display", "grid");
      await expect(footer).toHaveCSS("border-radius", "0px");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});

const active = '.intro-slide[data-active="true"]';

test("the panel presents the projects by itself until the visitor takes over", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/ar");
  const card = page.locator(".intro-study-identity");
  await expect(card.locator(active)).toContainText("زياد الحضريتي");
  await expect(card.locator(active)).toContainText("ارتواء", {
    timeout: 8000,
  });
  // One tap chooses a project and ends the show.
  await card.getByRole("button", { name: "وصل", exact: true }).click();
  await expect(card).toHaveAttribute("data-playing", "false");
  await expect(card.locator(active)).toHaveAttribute(
    "href",
    "/ar/projects/wasl",
  );
  await page.waitForTimeout(5000);
  await expect(card.locator(active)).toContainText("وصل");
  await page.mouse.move(0, 0);
  await card.getByRole("button", { name: "تشغيل العرض" }).click();
  await expect(card).toHaveAttribute("data-playing", "true");
});

test("swiping turns the panel in reading direction without opening a project", async ({
  page,
}) => {
  for (const [locale, forward] of [
    ["ar", 1],
    ["en", -1],
  ] as const) {
    await page.goto(`/${locale}`);
    const card = page.locator(".intro-study-identity");
    await expect(card).toHaveAttribute("data-playing", "true");
    const box = (await card.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.7;
    const swipe = async (distance: number) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + distance, y, { steps: 5 });
      await page.mouse.up();
    };
    await swipe(80 * forward);
    await swipe(80 * forward);
    await expect(card.locator(active)).toHaveAttribute("href", /bayn$/);
    await swipe(-80 * forward);
    await expect(card.locator(active)).toHaveAttribute("href", /h2o-calm$/);
    await expect(page).toHaveURL(new RegExp(`/${locale}$`));
  }
});

test("reduced motion keeps the panel still, and every slide fits", async ({
  page,
}) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const locale of ["ar", "en"]) {
      await page.goto(`/${locale}`);
      const card = page.locator(".intro-study-identity");
      await expect(card.locator(".intro-toggle")).toBeHidden();
      const steps = (await card.locator(".intro-steps").boundingBox())!;
      const frame = (await card.boundingBox())!;
      for (let n = 1; n <= 4; n++) {
        await card.locator(".intro-step").nth(n).click();
        const copy = (await card
          .locator(`${active} .intro-slide-copy strong`)
          .boundingBox())!;
        const link = (await card
          .locator(`${active} .intro-slide-open`)
          .boundingBox())!;
        expect(copy.y).toBeGreaterThanOrEqual(steps.y + steps.height - 8);
        expect(link.y + link.height).toBeLessThanOrEqual(
          frame.y + frame.height,
        );
      }
    }
  }
});

import { expect, test } from "@playwright/test";

import { localePath } from "../src/i18n/config";

for (const locale of ["ar", "en"] as const) {
  test(`a case study opens its details, changes language and leads back in ${locale}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(localePath(locale, "/projects/bayn"));
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      locale === "ar" ? "rtl" : "ltr",
    );
    await page.locator(".case-engineering > summary").click();
    await expect(page.locator("#process")).toBeVisible();
    await expect(page.locator("main")).toContainText("pgTAP");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(
        `${localePath(locale, "/projects/bayn").replace("?", "\\?")}$`,
      ),
    );
    const family = await page
      .locator("h1")
      .evaluate((title) => getComputedStyle(title).fontFamily);
    if (locale === "ar") expect(family).toContain("Plex");
    const other = locale === "ar" ? "en" : "ar";
    await page.locator(`.language-switch[hreflang="${other}"]`).click();
    await expect(page).toHaveURL(localePath(other, "/projects/bayn"));
    await page.locator(".case-back").click();
    await expect(page).toHaveURL(localePath(other, "/", "#project-orbit"));
    await expect(page.locator(".orbit-words h2")).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test(`all case studies load directly without horizontal overflow in ${locale}`, async ({
    page,
  }) => {
    for (const slug of ["bayn", "wedding-greetings", "wasl", "h2o-calm"]) {
      const response = await page.goto(localePath(locale, `/projects/${slug}`));
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
    const response = await page.goto(
      localePath(locale, "/projects/does-not-exist"),
    );
    expect(response?.status()).toBe(404);
  });
}

for (const locale of ["ar", "en"] as const) {
  test(`Wasl shows original screens and its completed date in ${locale}`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(localePath(locale, "/projects/wasl"));
    await expect(page.locator(".case-nav")).toContainText(
      locale === "ar" ? "مكتمل" : "Completed",
    );
    await expect(page.locator(".case-kind")).toContainText("2025 - 2026");
    await expect(page.locator(".wasl-route")).toHaveCount(0);
    const screens = page.locator(".wasl-screen-gallery img");
    await expect(screens).toHaveCount(6);
    const rows = await screens.evaluateAll((images) =>
      images.map((image) => image.getBoundingClientRect().top),
    );
    if (isMobile) expect(rows[2]).toBeGreaterThan(rows[0] + 20);
    else expect(Math.abs(rows[2] - rows[0])).toBeLessThan(2);
    await expect(
      page.locator(".case-hero-cover .wasl-cover-screens"),
    ).toHaveCSS("display", "flex");
    for (const screen of await screens.all()) {
      await screen.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          screen.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
    await page.locator(".wasl-screen-gallery").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: test.info().outputPath(`wasl-screens-${locale}.png`),
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

for (const locale of ["ar", "en"] as const) {
  test(`wedding greetings uses real local captures in ${locale}`, async ({
    page,
  }) => {
    await page.goto(localePath(locale, "/projects/wedding-greetings"));
    await expect(page.locator(".greeting-sheets")).toHaveCount(0);
    await expect(
      page.locator(".case-hero-cover .greeting-cover-screens"),
    ).toHaveCSS("display", "flex");
    const screens = page.locator(".wedding-screen-gallery img");
    await expect(screens).toHaveCount(6);
    for (const image of await screens.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.goto(localePath(locale, "/projects/wasl"));
    const logo = page.locator(".case-icon");
    await expect(logo).toBeVisible();
    await expect
      .poll(() =>
        logo.evaluate(
          (el) =>
            (el as HTMLImageElement).complete &&
            (el as HTMLImageElement).naturalWidth > 0,
        ),
      )
      .toBe(true);
  });
}

import { expect, test } from "@playwright/test";

test("the name panel fills the lower right corner and leaves the artwork open", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [320, 900],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [1710, 886],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    for (const locale of ["ar", "en"]) {
      await page.goto(`/${locale}`);
      await expect(page.locator(".stack-study-flow")).toHaveAttribute(
        "data-ready",
        "true",
      );
      await page.evaluate(() => document.fonts.ready);
      const art = page.locator(".hero-art");
      await expect(art).toBeVisible();
      const poster = art.locator("img");
      await poster.evaluate((el) => (el as HTMLImageElement).decode());
      expect(
        await poster.evaluate((el) => (el as HTMLImageElement).currentSrc),
      ).toContain(width <= 640 ? "poster-v4-mobile.webp" : "poster-v4.webp");
      const scene = (await art.boundingBox())!;
      const header = (await page.locator(".site-header").boundingBox())!;
      const content = (await page
        .locator(".intro-study-content")
        .boundingBox())!;
      const identity = page.locator(".intro-study-identity");
      await expect(identity.getByRole("heading", { level: 1 })).toBeVisible();
      const card = (await identity.boundingBox())!;
      expect(Math.abs(card.x + card.width - width)).toBeLessThan(1);
      expect(card.width * card.height).toBeLessThan(
        scene.width * scene.height * 0.3,
      );
      expect(card.y).toBeGreaterThan(header.y + header.height);
      expect(
        Math.abs(card.y + card.height - (scene.y + scene.height)),
      ).toBeLessThan(1);
      const name = identity.getByRole("heading", { level: 1 });
      expect(
        await name.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      // The Kaaba's right edge is 33% across the wide artwork; the phone
      // artwork is cropped to start beyond it.
      if (width > 640) {
        const kaabaRight = await poster.evaluate((el) => {
          const { width, height } = el.getBoundingClientRect();
          const drawn = Math.max(width, height * (1600 / 636));
          const position =
            parseFloat(getComputedStyle(el).objectPosition) / 100;
          return drawn * 0.33 - (drawn - width) * position;
        });
        expect(card.x).toBeGreaterThan(kaabaRight);
      }
      expect(scene.y).toBe(0);
      expect(scene.width).toBe(width);
      // The scene and the strip below it fill the first screen.
      expect(scene.height + content.height).toBeGreaterThanOrEqual(height - 1);
      expect(header.y + header.height).toBeLessThan(scene.y + scene.height);
      expect(content.y).toBeGreaterThanOrEqual(scene.y + scene.height - 1);
      await expect(art.locator("video")).toBeHidden();
      expect(content.height).toBeLessThan(401);
      for (const action of await page
        .locator(".intro-study-contact-line > *")
        .all()) {
        const box = (await action.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      expect(
        await art
          .locator("video")
          .evaluate((el) => (el as HTMLVideoElement).currentSrc),
      ).toBe("");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});

test("the video picks the right source and continues from its own first frame", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/ar");
  const video = page.locator(".hero-video");
  const media = () =>
    video.evaluate((el) => {
      const v = el as HTMLVideoElement;
      return { src: v.currentSrc, ratio: v.videoWidth / v.videoHeight };
    });
  await expect.poll(async () => (await media()).ratio).toBeGreaterThan(0);
  const { src, ratio } = await media();
  expect(src).toMatch(isMobile ? /motion-v4-mobile\.mp4$/ : /motion-v4\.mp4$/);
  const poster = page.locator(".hero-art img");
  const still = await poster.evaluate((el) => {
    const image = el as HTMLImageElement;
    return image.naturalWidth / image.naturalHeight;
  });
  expect(Math.abs(ratio - still)).toBeLessThan(0.02);
});

test("the video starts without waiting for scripts", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const video = page.waitForResponse(/mecca-motion-v4(-mobile)?\.mp4$/);
  await page.goto("/ar");
  expect((await video).status()).toBe(206);
  await context.close();
});

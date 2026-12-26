import { expect, test } from "@playwright/test";

test("the dialog stays centered, prevents background scrolling and returns focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects/wasl?lang=ar");
  const opener = page.getByRole("button", { name: "اسأل توأمي عن المشروع" });
  const dialog = page.getByRole("dialog");
  await opener.click();
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  const box = (await dialog.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(12);
  await page.screenshot({ path: test.info().outputPath("dialog.png") });
  await page
    .getByRole("button", { name: "إغلاق المحادثة", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  await opener.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("keyboard opening skips motion and Escape keeps its focus target", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects/wasl");
  const opener = page.getByRole("button", { name: "Ask my twin about this" });
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-input-mode",
    "keyboard",
  );
  await expect(page.getByRole("dialog")).toHaveCSS("transition-duration", "0s");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(opener).toBeFocused();
  await page.locator(".next-project").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/:\d+\/projects\/h2o-calm$/);
  await page.waitForLoadState("load");
  await expect(page.locator("html")).toHaveAttribute(
    "data-input-mode",
    "keyboard",
  );
  await expect(page.locator(".site-header")).toHaveCSS("position", "sticky");
  const back = page.locator(".case-back");
  await expect(back).toBeVisible();
  await back.focus();
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/:\d+\/#project-orbit$/);
});

test("the browser chrome follows the chosen theme through reload", async ({
  page,
}) => {
  await page.goto("/projects/wasl?lang=ar");
  await page.locator(".theme-switch").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const themeColors = page.locator('meta[name="theme-color"]');
  await expect
    .poll(() =>
      themeColors.evaluateAll((metas) =>
        metas.every((m) => m.getAttribute("content") === "#191b19"),
      ),
    )
    .toBe(true);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(() =>
      themeColors.evaluateAll((metas) =>
        metas.every((m) => m.getAttribute("content") === "#191b19"),
      ),
    )
    .toBe(true);
});

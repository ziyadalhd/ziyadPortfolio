import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/\/api\/digital-twin/, async (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        reply:
          "Ziyad focuses on mobile engineering, API integration, and clean architecture.",
      }),
    }),
  );
});

test("the twin opens on demand, replies, resets and returns focus on close", async ({
  page,
}) => {
  await page.goto("/#signal");
  const opener = page.getByRole("button", { name: "Ask My Digital Twin" });
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await Promise.all([
    dialog
      .getByRole("button", {
        name: "What are your strongest skills?",
      })
      .click(),
    page.waitForResponse(/\/api\/digital-twin/),
  ]);
  await expect(
    dialog.getByText(/Ziyad focuses on mobile engineering/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "New chat" }).click();
  await expect(
    dialog.getByText(/Hi, I'm the digital version of Ziyad/i),
  ).toBeVisible();
  await dialog
    .getByLabel("Ask about Ziyad's career")
    .fill("What kind of roles is Ziyad looking for?");
  await Promise.all([
    dialog.getByRole("button", { name: "Send message", exact: true }).click(),
    page.waitForResponse(/\/api\/digital-twin/),
  ]);
  await expect(
    dialog.getByText(/Ziyad focuses on mobile engineering/i),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test("a project page asks the twin about that project once", async ({
  page,
}) => {
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/digital-twin")) requests += 1;
  });
  await page.goto("/projects/wasl?lang=ar");
  const ask = page.getByRole("button", { name: "اسأل توأمي عن المشروع" });
  await ask.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("حدّثني عن مشروع وصل")).toBeVisible();
  await expect(
    dialog.getByText(/Ziyad focuses on mobile engineering/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "إغلاق المحادثة" }).click();
  await expect(dialog).not.toBeVisible();
  await ask.click();
  await expect(
    dialog.getByText(/Ziyad focuses on mobile engineering/i),
  ).toBeInViewport();
  expect(requests).toBe(1);
});

test("theme stays consistent through project, language and return navigation", async ({
  page,
}) => {
  await page.goto("/projects/wasl");
  await page.locator(".theme-switch").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(25, 27, 25)",
  );
  const background = await page
    .locator("body")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.locator(".next-project").click();
  await expect(page).toHaveURL(/:\d+\/projects\/h2o-calm$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page
      .locator("body")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe(background);
  await page.locator(".language-switch").click();
  await expect(page).toHaveURL(/\/projects\/h2o-calm\?lang=ar$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".case-back").click();
  await expect(page).toHaveURL(/\/\?lang=ar#project-orbit$/);
});

test("saved dark theme applies before application scripts load", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("ziyad-spec-theme", "dark"),
  );
  await page.route("**/_next/static/chunks/**/*.js", (route) => route.abort());
  await page.goto("/projects/wasl?lang=ar", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(25, 27, 25)",
  );
  await expect(page.locator(".language-switch")).toHaveText("");
  await expect(page.locator(".language-switch svg")).toBeVisible();
});

test("a project page keeps its controls and WhatsApp in reach at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const locale of ["ar", "en"]) {
    await page.goto(`/${locale}/projects/wasl`);
    const header = page.locator(".site-header");
    for (const name of [
      ".language-switch",
      ".theme-switch",
      ".contact-button",
    ]) {
      await expect(header.locator(name)).toBeInViewport({ ratio: 1 });
    }
    await expect(header.locator(".contact-button")).toHaveAttribute(
      "href",
      /wa\.me/,
    );
  }
});

import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from "@playwright/test";
import { fileURLToPath } from "node:url";

const screenshotDirectory = fileURLToPath(
  new URL("../docs/changes/dark-mode/", import.meta.url),
);

const LIGHT_PAGE_BACKGROUND = "rgb(240, 244, 245)";
const DARK_PAGE_BACKGROUND = "rgb(2, 20, 26)";
const DARK_PANEL_BACKGROUND = "rgb(4, 35, 46)";
const DARK_ERROR_BACKGROUND = "rgb(74, 26, 42)";

type Theme = "light" | "dark";

function themeToggle(page: Page) {
  return page.getByRole("button", { name: /Switch to (dark|light) mode/ });
}

async function expectTheme(page: Page, theme: Theme) {
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    theme === "dark" ? DARK_PAGE_BACKGROUND : LIGHT_PAGE_BACKGROUND,
  );
}

async function openApp(
  browser: Browser,
  storageState?: BrowserContextOptions["storageState"],
) {
  const context = await browser.newContext({ storageState });
  const page = await context.newPage();
  return { context, page };
}

async function settleCharts(page: Page) {
  await page.waitForLoadState("networkidle");
  // Recharts animates the revenue line on mount; wait for it to finish.
  await page.waitForTimeout(1500);
}

test("opens in light mode when no choice is stored", async ({ browser }) => {
  const { context, page } = await openApp(browser);
  await page.goto("/");
  await expectTheme(page, "light");
  await expect(
    page.getByRole("button", { name: "Switch to dark mode" }),
  ).toBeVisible();
  await context.close();
});

test("the toggle switches every section and a record detail page", async ({
  browser,
}) => {
  const { context, page } = await openApp(browser);
  const navigation = page.getByRole("navigation", {
    name: "Primary navigation",
  });

  await page.goto("/");
  await themeToggle(page).click();
  await expectTheme(page, "dark");

  for (const section of ["Organizations", "Contacts", "Deals", "Pipeline"]) {
    await navigation.getByRole("link", { name: section }).click();
    await expect(
      page.getByRole("heading", { name: section, exact: true }).first(),
    ).toBeVisible();
    await expectTheme(page, "dark");
  }

  await navigation.getByRole("link", { name: "Organizations" }).click();
  await page.getByRole("button", { name: "Open" }).first().click();
  await expect(page).toHaveURL(/\/organizations\/.+/);
  await expectTheme(page, "dark");

  await themeToggle(page).click();
  await expectTheme(page, "light");
  await navigation.getByRole("link", { name: "Dashboard" }).click();
  await expectTheme(page, "light");
  await context.close();
});

test("the chosen mode survives a reload and an application restart", async ({
  browser,
}) => {
  const first = await openApp(browser);
  await first.page.goto("/");
  await themeToggle(first.page).click();
  await first.page.reload();
  await expectTheme(first.page, "dark");

  const savedState = await first.context.storageState();
  await first.context.close();

  const restarted = await openApp(browser, savedState);
  await restarted.page.goto("/");
  await expectTheme(restarted.page, "dark");
  await restarted.context.close();
});

test("the add-deal dialog and error messages follow the mode", async ({
  browser,
}) => {
  const { context, page } = await openApp(browser);
  await page.goto("/deals");
  await themeToggle(page).click();

  await page.getByRole("button", { name: "+ New deal" }).click();
  const dialog = page.getByRole("dialog", { name: "Add deal" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("background-color", DARK_PANEL_BACKGROUND);
  await dialog.getByRole("button", { name: "Close" }).click();
  await context.close();

  const failing = await openApp(browser);
  await failing.page.route("**/api/deals**", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: '{"detail":"Test failure"}',
    }),
  );
  await failing.page.goto("/deals");
  await expectTheme(failing.page, "light");
  await themeToggle(failing.page).click();
  const errorPanel = failing.page.locator(".error-panel");
  await expect(errorPanel).toBeVisible({ timeout: 15000 });
  await expect(errorPanel).toHaveCSS("background-color", DARK_ERROR_BACKGROUND);
  await failing.context.close();
});

for (const theme of ["light", "dark"] as const) {
  test(`saves dashboard and pipeline screenshots in ${theme} mode`, async ({
    browser,
  }) => {
    const { context, page } = await openApp(browser);
    await page.goto("/");
    if (theme === "dark") {
      await themeToggle(page).click();
    }
    await expectTheme(page, theme);
    await settleCharts(page);
    await page.screenshot({
      path: `${screenshotDirectory}dashboard-${theme}.png`,
      fullPage: true,
    });

    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Pipeline" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Pipeline", exact: true }),
    ).toBeVisible();
    await expectTheme(page, theme);
    await settleCharts(page);
    await page.screenshot({
      path: `${screenshotDirectory}pipeline-${theme}.png`,
      fullPage: true,
    });
    await context.close();
  });
}

test("loads with no console errors or failed API calls in either mode", async ({
  browser,
}) => {
  for (const theme of ["light", "dark"] as const) {
    const { context, page } = await openApp(browser);
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("response", (response) => {
      if (response.url().includes("/api/") && response.status() >= 400) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });

    await page.goto("/");
    if (theme === "dark") {
      await themeToggle(page).click();
    }
    await page.goto("/pipeline");
    await page.goto("/organizations");
    await expectTheme(page, theme);
    expect(problems, `${theme} mode`).toEqual([]);
    await context.close();
  }
});

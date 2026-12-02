import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from "@playwright/test";

const LIGHT_PAGE_BACKGROUND = "rgb(240, 244, 245)";
const DARK_PAGE_BACKGROUND = "rgb(2, 20, 26)";

type ResolvedTheme = "light" | "dark";

async function expectTheme(page: Page, theme: ResolvedTheme) {
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    theme === "dark" ? DARK_PAGE_BACKGROUND : LIGHT_PAGE_BACKGROUND,
  );
}

async function signIn(page: Page) {
  await page.goto("/");
  await page.getByLabel("Email").fill("alex.rivera@accountable.test");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Sales cockpit" }),
  ).toBeVisible();
}

async function selectTheme(page: Page, label: "Light" | "Dark" | "System") {
  await page.getByRole("button", { name: /User menu/i }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

async function openApp(
  browser: Browser,
  options?: {
    storageState?: BrowserContextOptions["storageState"];
    colorScheme?: "light" | "dark";
  },
) {
  const context = await browser.newContext({
    storageState: options?.storageState,
    colorScheme: options?.colorScheme,
  });
  const page = await context.newPage();
  return { context, page };
}

test("switches between Light, Dark, and System and persists across reload", async ({
  browser,
}) => {
  const { context, page } = await openApp(browser, { colorScheme: "light" });
  await signIn(page);
  await expectTheme(page, "light");

  await selectTheme(page, "Dark");
  await expectTheme(page, "dark");

  await page.reload();
  await expectTheme(page, "dark");

  await selectTheme(page, "Light");
  await expectTheme(page, "light");

  await selectTheme(page, "System");
  await expectTheme(page, "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expectTheme(page, "dark");
  await context.close();
});

test("loads with no console errors or failed API calls in light and dark mode", async ({
  browser,
}) => {
  for (const theme of ["Light", "Dark"] as const) {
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

    await signIn(page);
    await selectTheme(page, theme);
    await page.goto("/pipeline");
    await page.goto("/organizations");
    await expectTheme(page, theme.toLowerCase() as ResolvedTheme);
    expect(problems, `${theme} mode`).toEqual([]);
    await context.close();
  }
});

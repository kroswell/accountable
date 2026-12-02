import { expect, test } from "@playwright/test";

test("signed-out routes show sign-in and direct API calls return 401", async ({
  page,
  request,
}) => {
  for (const path of [
    "/",
    "/organizations",
    "/contacts",
    "/deals",
    "/pipeline",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  }

  for (const apiPath of [
    "/api/organizations",
    "/api/contacts",
    "/api/deals",
    "/api/activities",
    "/api/pipeline",
    "/api/dashboard",
    "/api/search?q=north",
  ]) {
    const response = await request.get(`http://127.0.0.1:8000${apiPath}`);
    expect(response.status()).toBe(401);
  }
});

test("signing in grants access and signing out returns to sign-in", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("alex.rivera@accountable.test");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(
    page.getByRole("heading", { name: "Sales cockpit" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /User menu/i })).toHaveText(
    "AR",
  );

  await page.getByRole("button", { name: /User menu/i }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

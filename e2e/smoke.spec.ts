import { test, expect } from "@playwright/test";

test("opens the populated sales cockpit and displays attribution", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("alex.rivera@accountable.test");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(
    page.getByRole("heading", { name: "Sales cockpit" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Revenue won" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pipeline funnel" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pipeline board" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Pipeline" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Primary navigation" })
    .getByRole("link", { name: "Deals" })
    .click();
  await expect(
    page.getByRole("columnheader", { name: "Added by" }),
  ).toBeVisible();
  await expect(page.getByText("Sample data").first()).toBeVisible();

  await page.getByRole("button", { name: "Open" }).first().click();
  await expect(page.getByText(/Added by/i).first()).toBeVisible();
  await expect(page.getByText(/Last changed by/i)).toBeVisible();

  await page.getByLabel("Description").fill("Checked in with buyer");
  await page.getByRole("button", { name: "Save activity" }).click();
  await expect(page.getByText(/Added by Alex Rivera/i)).toBeVisible();
});

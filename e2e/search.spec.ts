import { expect, test } from "@playwright/test";

test("top-bar search finds organization, contact, and deal and opens detail pages", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("alex.rivera@accountable.test");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Sales cockpit" }),
  ).toBeVisible();

  const searchBox = page.getByRole("combobox", {
    name: /Search organizations/i,
  });
  await searchBox.fill("nOrTh");
  await expect(
    page.getByRole("option", { name: /^Northstar Analytics/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("option", { name: /^Northstar data platform/i }),
  ).toBeVisible();
  await page.getByRole("option", { name: /^Northstar Analytics/i }).click();
  await expect(page).toHaveURL(/\/organizations\/org-1/);
  await expect(
    page.getByRole("heading", { name: "Northstar Analytics" }),
  ).toBeVisible();

  await searchBox.fill("aVeRy");
  await page.getByRole("option", { name: /Avery Chen/i }).click();
  await expect(page).toHaveURL(/\/contacts\/contact-1/);
  await expect(page.getByRole("heading", { name: "Avery Chen" })).toBeVisible();

  await searchBox.fill("hArBoR pAtIeNt");
  await page.getByRole("option", { name: /Harbor patient insights/i }).click();
  await expect(page).toHaveURL(/\/deals\/deal-4/);
  await expect(
    page.getByRole("heading", { name: "Harbor patient insights" }),
  ).toBeVisible();
});

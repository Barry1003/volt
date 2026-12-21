import { expect, test } from "@playwright/test";

test("the second homepage section shows usable product cards on a phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone");

  await page.goto("/");
  const section = page.locator('section[aria-labelledby="anatomy-mobile-title"]');
  await section.scrollIntoViewIfNeeded();

  await expect(section.getByRole("heading", { name: "Inside every device" })).toBeVisible();
  await expect(section.locator("article")).toHaveCount(4);

  const first = section.locator("article").first();
  await first.scrollIntoViewIfNeeded();
  await expect(first.getByRole("img", { name: /iPhone 15 Pro Max/ })).toBeVisible();
  await expect(first.getByText("Volt Lab Verified")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

  await first.getByRole("link", { name: "View device" }).click();
  await expect(page).toHaveURL(/\/product\/iphone-15-pro-max$/);
});

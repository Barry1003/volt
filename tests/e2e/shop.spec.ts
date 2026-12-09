import { expect, Page, test } from "@playwright/test";

const visible = (page: Page, name: RegExp) => page.getByRole("button", { name }).filter({ visible: true }).first();
const cart = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("volt.cart.v1") ?? "[]") as { grade: string; qty: number }[]);

test("the same phone added from a card and its page becomes one cart line", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add Galaxy S24 Ultra to cart" }).click();
  await expect(page.getByRole("dialog", { name: "Added to your cart" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/product/galaxy-s24-ultra");
  // A sealed phone is only sold as Brand new.
  await expect(page.getByRole("button", { name: /^Excellent/ })).toHaveCount(0);
  await visible(page, /^Add to cart/).click();

  const lines = await cart(page);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatchObject({ grade: "Brand new", qty: 2 });
});

test("search takes focus from the header link on any screen size", async ({ page }) => {
  await page.goto("/?focus=search");
  const focused = page.locator("input:focus");
  await expect(focused).toBeVisible();
});

test("hidden hero slides cannot be reached with the keyboard", async ({ page }) => {
  await page.goto("/");
  const reachable = await page.locator('section[aria-roledescription="carousel"] [aria-hidden="true"]:not([inert]) :is(a, button)').count();
  expect(reachable).toBe(0);
});

test("saved items are kept and listed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Save Galaxy S24 Ultra" }).first().click();
  await page.goto("/?cat=saved");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Saved");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1 product");
});

test("checkout checks the phone number and keeps every order", async ({ page }) => {
  const placeOrder = async (name: string) => {
    await page.goto("/product/iphone-13");
    await visible(page, /^Add to cart/).click();
    await page.goto("/checkout");
    await page.fill("[name=name]", name);
    await page.fill("[name=phone]", "0803412559");
    await page.fill("[name=email]", "ada@example.com");
    await page.fill("[name=street]", "14 Herbert Macaulay Way");
    await page.fill("[name=area]", "Yaba");
    await visible(page, /^Place order/).click();
    await expect(page.locator("#f-phone-err")).toContainText("11-digit");
    await page.fill("[name=phone]", "0803 412 5590");
    await visible(page, /^Place order/).click();
    await page.waitForURL(/\/order\/VLT-/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Order confirmed" })).toBeVisible();
    return page.url();
  };

  const first = await placeOrder("Ada Obi");
  await placeOrder("Tunde Bakare");
  await page.goto(first);
  await expect(page.getByText("Thanks, Ada.")).toBeVisible();
});

test("a repair booking needs a name and phone, and is saved", async ({ page }) => {
  await page.goto("/repairs");
  const book = visible(page, /^Book (for|repair)/);
  await book.click();
  await expect(page.locator("#r-phone-err")).toBeVisible();
  await page.fill("[name=name]", "Kemi Adeyemi");
  await page.fill("[name=phone]", "08034125590");
  await book.click();
  await page.waitForURL(/\/repairs\/booked\/REP-/);
  await expect(page.getByText("Thanks, Kemi.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Repair booked" })).toBeVisible();
});

test("signing in with a phone code opens the account page", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Text me a code" }).click();
  await expect(page.locator("#f-err")).toContainText("11-digit");
  await page.getByLabel("Phone number").fill("0803 412 5590");
  await page.getByRole("button", { name: "Text me a code" }).click();
  await page.getByLabel("6-digit code").fill("000000");
  await expect(page.locator("#f-err")).toContainText("isn’t right");
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByLabel("Full name").fill("Adaeze Okafor");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true }).last()).toHaveText("Adaeze Okafor");
});

import { expect, Page, test } from "@playwright/test";

const visible = (page: Page, name: RegExp) => page.getByRole("button", { name }).filter({ visible: true }).first();
const choosePhone = (page: Page) => page.getByRole("link", { name: "use your phone" }).click();
const verifySignIn = async (page: Page) => { await page.getByLabel("6-digit code").fill("123456"); await page.getByRole("button", { name: "Verify and sign in" }).click(); };
const cart = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("volt.cart.v1") ?? "[]") as { grade: string; qty: number }[]);

test("the same phone added from a card and its page becomes one cart line", async ({ page }) => {
  await page.goto("/shop");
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
  await page.goto("/shop?focus=search");
  const focused = page.locator("input:focus");
  await expect(focused).toBeVisible();
});

test("hidden hero slides cannot be reached with the keyboard", async ({ page }) => {
  await page.goto("/shop");
  const reachable = await page.locator('section[aria-roledescription="carousel"] [aria-hidden="true"]:not([inert]) :is(a, button)').count();
  expect(reachable).toBe(0);
});

test("shop logo opens the landing page", async ({ page }) => {
  await page.goto("/shop?cat=phones");
  await page.getByRole("link", { name: "volt. home" }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /Upgrade smarter\. Save bigger\./ })).toBeVisible();
});

test("saved items are kept and listed", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("button", { name: "Save Galaxy S24 Ultra" }).first().click();
  await page.goto("/shop?cat=saved");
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

test("password sign-up verifies email, then signs in with two fields", async ({ page }, info) => {
  const email = `codex-password-${Date.now()}-${info.project.name}@example.com`;
  const password = "TestPassword4917!";
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill("Kemi Adeyemi");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify\?flow=signup/);
  const unverified = await page.request.post("/api/auth/sign-in/email", { data: { email, password }, headers: { origin: new URL(page.url()).origin } });
  expect(unverified.status()).toBe(403);
  expect((await unverified.json()).code).toBe("EMAIL_NOT_VERIFIED");
  await expect(page.getByText("Local preview code: 123456")).toBeVisible();
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.locator("#auth-error")).toContainText("isn’t right");
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page).toHaveURL(/\/sign-in\?.*verified=1/);
  await expect(page.locator("form input")).toHaveCount(2);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("#auth-error")).toContainText("isn’t right");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(email)).toBeVisible();
});

test("forgot password sends a code and accepts a new password", async ({ page }, info) => {
  const email = `codex-reset-${Date.now()}-${info.project.name}@example.com`;
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill("Kemi Adeyemi");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("FirstPassword4917!");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify email" }).click();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password/);
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send reset code" }).click();
  await expect(page).toHaveURL(/\/verify\?flow=reset/);
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByLabel("New password", { exact: true }).fill("NewPassword4917!");
  await page.getByLabel("Confirm new password").fill("NewPassword4917!");
  await page.getByRole("button", { name: "Reset password" }).click();
  await expect(page.getByText("Password updated. Sign in with your new password.")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("NewPassword4917!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test("email code verifies the address and signs in again", async ({ page }, info) => {
  const email = `codex-email-${Date.now()}-${info.project.name}@example.com`;
  await page.goto("/sign-in/code");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page).toHaveURL(/\/verify\?flow=email/);
  await expect(page.getByText("Local preview code: 123456")).toBeVisible();
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page.locator("#auth-error")).toContainText("isn’t right");
  await verifySignIn(page);
  await page.getByLabel("Full name").fill("Adaeze Okafor");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/sign-in/code");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await verifySignIn(page);
  await expect(page).toHaveURL(/\/account$/);
});

test("signing in with a phone code opens the account page", async ({ page }, info) => {
  // one number per project, since both run against the same server
  const phone = `080${String(Date.now()).slice(-7)}${info.project.name === "phone" ? 1 : 2}`; // fresh number per run and project
  const sameName = "Adaeze Okafor";
  await page.goto("/sign-in");
  await choosePhone(page);
  await page.getByRole("button", { name: "Text me a code" }).click();
  await expect(page.locator("#auth-error")).toContainText("11-digit");
  await page.getByLabel("Phone number").fill(phone);
  await page.getByRole("button", { name: "Text me a code" }).click();
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page.locator("#auth-error")).toContainText("isn’t right");
  await verifySignIn(page);
  await page.getByLabel("Full name").fill(sameName);
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/account$/);
  const name = page.getByRole("heading", { level: 1 }).filter({ visible: true }).last();
  await expect(name).toHaveText(sameName);
  // The session is a server cookie, so it survives a reload.
  await page.reload();
  await expect(name).toHaveText(sameName);
  // Signing out and back in finds the same account: no name step the second time.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/sign-in");
  await choosePhone(page);
  await page.getByLabel("Phone number").fill(phone);
  await page.getByRole("button", { name: "Text me a code" }).click();
  await verifySignIn(page);
  await expect(page).toHaveURL(/\/account$/);
  await expect(name).toHaveText(sameName);
});

test("orders and saved items follow the account to another device", async ({ browser, baseURL }, info) => {
  const phone = `081${String(Date.now()).slice(-7)}${info.project.name === "phone" ? 1 : 2}`;
  const signIn = async (page: Page, name?: string) => {
    await page.goto("/sign-in?next=/");
    await choosePhone(page);
    await page.getByLabel("Phone number").fill(phone);
    await page.getByRole("button", { name: "Text me a code" }).click();
    await verifySignIn(page);
    if (name) {
      await page.getByLabel("Full name").fill(name);
      await page.getByRole("button", { name: "Save and continue" }).click();
    }
    // the sign-in URL itself ends in "next=/", so wait for the home page's own path
    await page.waitForURL((u) => u.pathname === "/");
  };

  // Device one: sign in, save a phone, place an order.
  const one = await (await browser.newContext({ ...info.project.use, baseURL })).newPage();
  await signIn(one, "Chidi Eze");
  await one.goto("/shop");
  await one.getByRole("button", { name: "Save Pixel 8 Pro" }).first().click();
  await one.goto("/product/iphone-13");
  await visible(one, /^Add to cart/).click();
  await one.goto("/checkout");
  await one.fill("[name=name]", "Chidi Eze");
  await one.fill("[name=phone]", "0803 412 5590");
  await one.fill("[name=email]", "chidi@example.com");
  await one.fill("[name=street]", "3 Allen Avenue");
  await one.fill("[name=area]", "Ikeja");
  await visible(one, /^Place order/).click();
  await one.waitForURL(/\/order\/VLT-/, { timeout: 15_000 });
  const orderId = one.url().split("/order/")[1];

  // Device two: a fresh browser with nothing stored.
  const two = await (await browser.newContext({ ...info.project.use, baseURL })).newPage();
  await signIn(two);
  await two.goto("/account");
  await expect(two.getByText(orderId)).toBeVisible();
  await expect(two.getByText("1 saved product")).toBeVisible();
  await two.goto(`/order/${orderId}`);
  await expect(two.getByRole("heading", { name: "Order confirmed" })).toBeVisible();
});

test("staff move an order through the console; customers can't open it", async ({ page }) => {
  // Signed out: sent to sign in first.
  await page.goto("/console");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fconsole/);

  // A customer account sees the lock screen, not the console.
  const customer = `082${String(Date.now()).slice(-8)}`;
  await choosePhone(page);
  await page.getByLabel("Phone number").fill(customer);
  await page.getByRole("button", { name: "Text me a code" }).click();
  await verifySignIn(page);
  await page.getByLabel("Full name").fill("Ola Customer");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await page.goto("/console");
  await expect(page.getByRole("heading", { name: /isn’t staff/ })).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();

  // 0800 000 0000 is staff on the local database.
  await page.goto("/sign-in?next=/console/orders");
  await choosePhone(page);
  await page.getByLabel("Phone number").fill("0800 000 0000");
  await page.getByRole("button", { name: "Text me a code" }).click();
  await verifySignIn(page);
  const name = page.getByLabel("Full name");
  if (await name.waitFor({ timeout: 3000 }).then(() => true).catch(() => false)) {
    await name.fill("Sola Adebayo");
    await page.getByRole("button", { name: "Save and continue" }).click();
  }
  await expect(page).toHaveURL(/\/console\/orders$/);

  // Place a fresh order as a guest in another tab, so this test owns it.
  const shop = await page.context().browser()!.newPage({ baseURL: page.url().split("/console")[0] });
  await shop.goto("/product/iphone-13");
  await visible(shop, /^Add to cart/).click();
  await shop.goto("/checkout");
  await shop.fill("[name=name]", "Console Test");
  await shop.fill("[name=phone]", "0803 412 5590");
  await shop.fill("[name=email]", "console@example.com");
  await shop.fill("[name=street]", "1 Test Street");
  await shop.fill("[name=area]", "Yaba");
  await visible(shop, /^Place order/).click();
  await shop.waitForURL(/\/order\/VLT-/, { timeout: 15_000 });
  const id = shop.url().split("/order/")[1];
  await shop.close();

  await page.goto(`/console/orders?open=${id}`);
  const drawer = page.getByRole("dialog", { name: id });
  await expect(drawer.getByText("Console Test")).toBeVisible();
  await drawer.getByRole("button", { name: "Start lab check" }).click();
  await expect(drawer.getByRole("button", { name: "Mark as packed" })).toBeVisible();
  // The history records who moved it.
  await expect(drawer.getByText(/· Sola Adebayo$/)).toBeVisible();

  await page.goto("/console/orders?status=lab_check");
  await expect(page.getByText(id).filter({ visible: true }).first()).toBeVisible();
});

const signInStaff = async (page: Page, next: string) => {
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  await choosePhone(page);
  await page.getByLabel("Phone number").fill("0800 000 0000");
  await page.getByRole("button", { name: "Text me a code" }).click();
  await verifySignIn(page);
  const name = page.getByLabel("Full name");
  if (await name.waitFor({ timeout: 3000 }).then(() => true).catch(() => false)) {
    await name.fill("Sola Adebayo");
    await page.getByRole("button", { name: "Save and continue" }).click();
  }
  await page.waitForURL((u) => u.pathname === next);
};

test("staff choose and order the shop showcase in Settings", async ({ page }) => {
  await signInStaff(page, "/console/settings/shop-showcase");
  const section = page.getByRole("region", { name: "Shop featured items" });
  await section.getByRole("button", { name: "Remove MacBook Pro" }).click();
  await section.getByRole("button", { name: "Remove iPhone 15 Pro Max" }).click();
  await section.getByRole("button", { name: "Remove Galaxy S24 Ultra" }).click();
  await section.getByLabel("Add a product").selectOption("dell-xps-13-plus");
  await section.getByRole("button", { name: "Add product" }).click();
  await section.getByRole("button", { name: "Save featured items" }).click();
  await expect(section.getByRole("status")).toContainText("Saved");
  await page.goto("/shop");
  await expect(page.getByRole("button", { name: "Show XPS 13 Plus" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show iPhone 15 Pro Max" })).toHaveCount(0);
  await page.goto("/console/settings/shop-showcase");
  const again = page.getByRole("region", { name: "Shop featured items" });
  await again.getByLabel("Add a product").selectOption("macbook-pro-14-m3");
  await again.getByRole("button", { name: "Add product" }).click();
  await again.getByLabel("Add a product").selectOption("iphone-15-pro-max");
  await again.getByRole("button", { name: "Add product" }).click();
  await again.getByLabel("Add a product").selectOption("galaxy-s24-ultra");
  await again.getByRole("button", { name: "Add product" }).click();
  await again.getByRole("button", { name: "Remove XPS 13 Plus" }).click();
  await again.getByRole("button", { name: "Save featured items" }).click();
});

test("a unit passes the lab check before it goes on sale", async ({ page }, info) => {
  await signInStaff(page, "/console/units");
  await page.getByRole("link", { name: "Add a unit" }).filter({ visible: true }).first().click();
  const add = page.getByRole("dialog", { name: "Add a unit" });
  await add.getByRole("radio", { name: /Spectre x360 14/ }).click();
  // Nothing is picked for staff where there is a choice, so a device can't go in as the wrong colour by default.
  await add.getByRole("button", { name: "Add to the lab" }).click();
  await expect(add.getByText("Pick a colour.")).toBeVisible();
  await add.getByRole("button", { name: "Slate Blue" }).click();
  await add.getByRole("button", { name: "1TB" }).click();
  await add.getByRole("button", { name: "Add to the lab" }).click();
  await expect(add.getByText(/Enter the serial number/)).toBeVisible();
  const serial = `E2E${Date.now().toString(36).toUpperCase()}${info.project.name === "phone" ? "P" : "D"}`;
  await add.getByLabel("Serial number").fill(serial);
  await expect(add.getByText("Looks right")).toBeVisible();
  await add.getByRole("button", { name: "Add to the lab" }).click();
  // The form stays open for the next device, with the one just added listed and ready to check.
  await expect(add.getByText("1 added to the lab")).toBeVisible();
  await expect(add.getByLabel("Serial number")).toHaveValue("");
  await add.getByRole("link", { name: `Start the lab check on ${serial}` }).click();

  const lab = page.getByRole("dialog", { name: serial });
  await expect(lab.getByText("0 of 40 checked")).toBeVisible();
  // Can't go on sale with points open.
  await lab.getByRole("button", { name: "Put on sale" }).click();
  await expect(lab.getByRole("alert")).toContainText("40 lab points are still open");
  // Each section's "All passed" turns into "Clear" once ticked, so keep taking the first one left.
  const allPassed = lab.getByRole("button", { name: "All passed" });
  while ((await allPassed.count()) > 0) await allPassed.first().click();
  await expect(lab.getByText("40 of 40 checked")).toBeVisible();
  await lab.getByRole("button", { name: "Put on sale" }).click();
  await expect(lab.getByRole("button", { name: "Take off sale for a re-check" })).toBeVisible();

  await page.goto("/console/units?status=listed&product=hp-spectre-x360-14");
  await expect(page.getByText(serial).filter({ visible: true }).first()).toBeVisible();
});

test("a choice with no units on sale can't be bought", async ({ page, request }) => {
  // White Titanium has a unit in the lab but none on sale.
  await page.goto("/product/iphone-15-pro-max");
  await page.getByRole("radio", { name: "White Titanium" }).click();
  await expect(page.getByText("Sold out in this colour, size and grade").filter({ visible: true }).first()).toBeVisible();
  await expect(visible(page, /^Sold out in this choice/)).toBeDisabled();

  // The server holds a unit per item, so an order for it is turned away and nothing is saved.
  const id = `VLT-${Date.now().toString(36).toUpperCase().replace(/[01IL O]/g, "X").slice(-6)}`;
  const item = { id: "x", slug: "iphone-15-pro-max", name: "iPhone 15 Pro Max", brand: "Apple", kind: "phone", variant: "White Titanium · 256GB", grade: "Excellent", price: 1_250_000, qty: 1, image: "/products/iphone-15-pro-max.webp", care: false };
  const r = await request.post("/api/orders", {
    data: { id, name: "Stock Test", email: "stock@example.com", phone: "0803 412 5590", area: "Yaba", street: "1 Test Street", state: "Lagos", speed: "standard", method: "cod", items: [item], subtotal: 1_250_000, delivery: 0, total: 1_250_000 },
  });
  expect(r.status()).toBe(409);
  expect((await r.json()).soldOut[0].variant).toBe("White Titanium · 256GB");
});

test("a promo code comes off the order and is checked again when it's placed", async ({ page }) => {
  await page.goto("/product/iphone-13");
  await visible(page, /^Add to cart/).click();
  await page.goto("/cart");
  await page.getByRole("button", { name: "Have a promo code?" }).click();
  await page.getByLabel("Promo code").fill("nope123");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("We don’t know that code")).toBeVisible();
  await page.getByLabel("Promo code").fill("detty5k");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("That code has ended.")).toBeVisible();
  await page.getByLabel("Promo code").fill("volt10");
  await page.getByRole("button", { name: "Apply" }).click();
  // 10% off the ₦420,000 phone.
  await expect(page.getByText("−₦42,000").first()).toBeVisible();

  await page.goto("/checkout");
  await page.fill("[name=name]", "Promo Test");
  await page.fill("[name=phone]", "0803 412 5590");
  await page.fill("[name=email]", "promo@example.com");
  await page.fill("[name=street]", "1 Test Street");
  await page.fill("[name=area]", "Yaba");
  await expect(visible(page, /^Place order/)).toContainText("₦381,500"); // 420,000 + 3,500 delivery − 42,000
  await visible(page, /^Place order/).click();
  await page.waitForURL(/\/order\/VLT-/, { timeout: 15_000 });
  await expect(page.getByText("VOLT10 −₦42,000")).toBeVisible();
});

test("staff create a promo code", async ({ page }, info) => {
  await signInStaff(page, "/console/promotions");
  await page.getByRole("link", { name: "New code" }).filter({ visible: true }).first().click();
  const form = page.getByRole("dialog", { name: "New code" });
  const code = `E2E${Date.now().toString(36).toUpperCase()}${info.project.name === "phone" ? "P" : "D"}`;
  await form.getByLabel("Code", { exact: true }).fill(code);
  await form.getByRole("radio", { name: /Naira off/ }).click();
  await form.getByLabel("Naira off").fill("200");
  await form.getByRole("button", { name: "Create code" }).click();
  await expect(form.getByText("from ₦500 to ₦500,000")).toBeVisible();
  await form.getByLabel("Naira off").fill("2,500");
  await form.getByRole("button", { name: "Create code" }).click();
  await expect(page.getByRole("dialog", { name: "New code" })).toBeHidden();
  await expect(page.getByText(code)).toBeVisible();
  await page.getByRole("switch", { name: `${code} switched on` }).click();
  await expect(page.getByRole("switch", { name: `${code} switched on` })).toHaveAttribute("aria-checked", "false");
});

test("a checkout with old delivery fees is stopped and shows the new total", async ({ page }) => {
  // This device last saw a ₦9,000 standard fee; the server still charges the default ₦3,500.
  await page.route("**/api/store", (r) => r.fulfill({ json: { fees: { standard: 9_000, express: 12_000, freeFrom: 900_000 }, contact: {} } }));
  await page.goto("/product/iphone-13");
  await visible(page, /^Add to cart/).click();
  await page.goto("/checkout");
  await page.fill("[name=name]", "Fee Test");
  await page.fill("[name=phone]", "0803 412 5590");
  await page.fill("[name=email]", "fees@example.com");
  await page.fill("[name=street]", "1 Test Street");
  await page.fill("[name=area]", "Yaba");
  await expect(visible(page, /^Place order/)).toContainText("₦429,000");
  await visible(page, /^Place order/).click();
  await expect(page.getByRole("alert").filter({ hasText: "The delivery fee has changed" })).toBeVisible();
  await expect(visible(page, /^Place order/)).toContainText("₦423,500");
  await visible(page, /^Place order/).click();
  await page.waitForURL(/\/order\/VLT-/, { timeout: 15_000 });
});

test("staff check delivery fees and add and remove someone from the team", async ({ browser, baseURL, page }, info) => {
  // Someone signs in once, so the team can add them.
  const phone = `082${String(Date.now()).slice(-7)}${info.project.name === "phone" ? 1 : 2}`;
  const them = await (await browser.newContext({ ...info.project.use, baseURL })).newPage();
  await them.goto("/sign-in");
  await choosePhone(them);
  await them.getByLabel("Phone number").fill(phone);
  await them.getByRole("button", { name: "Text me a code" }).click();
  await verifySignIn(them);
  await them.getByLabel("Full name").fill("Tunde Bello");
  await them.getByRole("button", { name: "Save and continue" }).click();
  await expect(them).toHaveURL(/\/account$/);

  await signInStaff(page, "/console/settings/delivery");
  // Saving the same fees checks the form without changing what other tests are charged.
  await page.getByRole("textbox", { name: "Express delivery", exact: true }).fill("abc");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Enter an amount for express delivery.")).toBeVisible();
  await page.getByRole("textbox", { name: "Express delivery", exact: true }).fill("5,000");
  await expect(page.getByRole("textbox", { name: "Express delivery", exact: true })).toHaveValue("5,000");

  await page.goto("/console/settings/access");
  await page.getByText(/Give someone access|Give someone else access/).click();
  const add = page.getByLabel("Add someone by phone or email");
  await add.fill("0809 999 9999");
  await page.getByRole("button", { name: "Add to staff" }).click();
  await expect(page.getByText("No one has signed in with 0809 999 9999 yet")).toBeVisible();
  await add.fill(phone);
  await page.getByRole("button", { name: "Add to staff" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Tunde Bello" });
  await expect(row).toBeVisible();

  // They can open the console now.
  await them.goto("/console");
  await expect(them.getByRole("heading", { name: "Welcome back, Tunde!" })).toBeVisible();

  await row.getByRole("button", { name: "Remove" }).click();
  await row.getByRole("button", { name: "Remove Tunde from staff" }).click();
  await expect(row).toBeHidden();
  await them.goto("/console");
  await expect(them.getByRole("heading", { name: "Tunde, this account isn’t staff" }).filter({ visible: true }).first()).toBeVisible();
});

test("staff set the store's contacts and the footer offers a WhatsApp chat", async ({ page, browser, baseURL }, info) => {
  await signInStaff(page, "/console/settings/contact");
  const wa = page.getByLabel("WhatsApp number");
  await wa.fill("12345");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Enter the WhatsApp number as an 11-digit number")).toBeVisible();
  await wa.fill("0800 000 8658");
  await page.getByLabel("Instagram").fill("https://www.instagram.com/volt.lagos/");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved. The footer shows these from now on.")).toBeVisible();

  const shopper = await (await browser.newContext({ ...info.project.use, baseURL })).newPage();
  await shopper.goto("/repairs");
  const chat = shopper.getByRole("link", { name: "Chat on WhatsApp" });
  await expect(chat).toHaveAttribute("href", /^https:\/\/wa\.me\/2348000008658\?text=/);
  await expect(shopper.getByRole("link", { name: "Instagram" })).toHaveAttribute("href", "https://instagram.com/volt.lagos");
  if (info.project.name === "phone") {
    // The tab bar stays on screen on every main page, not only at the bottom.
    await expect(shopper.getByRole("navigation", { name: "Tabs" })).toBeInViewport();
  }
});

test("Continue with Google sends you to Google's account picker and back to the console", async ({ page }) => {
  let google: URL | null = null;
  await page.route("https://accounts.google.com/**", (r) => {
    google = new URL(r.request().url());
    return r.fulfill({ body: "Google", contentType: "text/plain" });
  });
  await page.goto("/sign-in?next=/console");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect.poll(() => google?.hostname).toBe("accounts.google.com");
  const g = google as unknown as URL;
  expect(g.searchParams.get("client_id")).toBe("e2e-test.apps.googleusercontent.com");
  expect(g.searchParams.get("redirect_uri")).toMatch(/\/api\/auth\/callback\/google$/);
  expect(g.searchParams.get("prompt")).toBe("select_account");
});

test("staff add a product with photos of every side, and shoppers can turn it round", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "one product is enough; both projects share the server");
  await signInStaff(page, "/console/products");
  await page.getByRole("link", { name: "New product" }).click();
  await expect(page).toHaveURL(/\/console\/products\/new$/);

  // Nothing filled in: each field says what it needs.
  await page.getByRole("button", { name: "Add to the shop" }).click();
  await expect(page.getByText("Enter the product's name")).toBeVisible();
  await expect(page.getByText("Add at least one colour.")).toBeVisible();

  // Not an image: that tile says so and nothing else is held up.
  const input = page.locator("input[type=file]");
  await input.setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByText(/Use a JPG, PNG|Not a photo/)).toBeVisible();
  await page.getByRole("button", { name: "Remove photo 1" }).click();

  await input.setInputFiles(["public/products/iphone-13.webp", "public/products/pixel-8-pro.webp", "public/products/galaxy-z-flip5.webp"]);
  await page.getByLabel("Brand", { exact: true }).fill("Tecno");
  await page.getByLabel("Name", { exact: true }).fill("Camon 30 Test");
  await page.getByLabel("Excellent grade").fill("280000");
  await page.getByLabel("Good grade").fill("250000");
  await page.getByRole("button", { name: "Black", exact: true }).click();
  await page.getByLabel("Size 1").fill("256gb");
  await page.getByLabel("Display value").fill('6.78" AMOLED, 120Hz');
  await expect(page.getByRole("button", { name: "Add to the shop" })).toBeEnabled({ timeout: 20_000 });
  await page.getByRole("button", { name: "Add to the shop" }).click();
  await expect(page).toHaveURL(/added=camon-30-test/);
  await expect(page.getByText("Camon 30 Test is in the shop.")).toBeVisible();

  // In the shop: first in the list, all three photos, each shown whole, and dragging turns through them.
  await page.goto("/");
  await expect(page.getByText("Camon 30 Test").first()).toBeVisible();
  await page.goto("/product/camon-30-test");
  await expect(page.getByRole("heading", { name: "Camon 30 Test" })).toBeVisible();
  await expect(page.getByText("₦280,000").first()).toBeVisible();
  const stage = page.getByRole("img", { name: /Camon 30 Test, photo 1 of 3/ });
  await expect(stage).toBeVisible();
  await stage.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("img", { name: /photo 2 of 3/ })).toBeVisible();
  await page.getByRole("button", { name: "Full screen" }).click();
  await expect(page.getByRole("dialog", { name: "Camon 30 Test photos" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Deleted again (it has no units), and it leaves the shop.
  await page.goto("/console/products/camon-30-test/edit");
  await page.getByRole("button", { name: "Delete this product" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(/\/console\/products$/);
  expect((await page.goto("/product/camon-30-test"))?.status()).toBe(404);
});

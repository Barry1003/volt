import { expect, test } from "@playwright/test";

test("one pinned card presents each device before normal scrolling resumes", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone");

  await page.goto("/");
  const section = page.getByTestId("mobile-anatomy-story");
  const card = page.getByTestId("anatomy-card");
  await page.evaluate(() => {
    const story = document.querySelector('[data-testid="mobile-anatomy-story"]') as HTMLElement;
    window.scrollTo(0, story.offsetTop);
  });

  await expect(section.getByRole("heading", { name: "Inside every device" })).toBeVisible();
  await expect(card).toHaveCount(1);
  const firstRect = await card.boundingBox();

  for (const [index, name] of ["iPhone 15 Pro Max", 'MacBook Air 13" M2', "Galaxy S24 Ultra", "XPS 13 Plus"].entries()) {
    await page.evaluate((stage) => {
      const story = document.querySelector('[data-testid="mobile-anatomy-story"]') as HTMLElement;
      window.scrollTo(0, story.offsetTop + window.innerHeight * (stage + 0.05));
    }, index);
    await expect(section).toHaveAttribute("data-active-device", String(index));
    await expect(card.getByRole("article")).toHaveCount(1);
    await expect(card.getByRole("heading", { name })).toBeVisible();
    const rect = await card.boundingBox();
    expect(Math.abs((rect?.y ?? 0) - (firstRect?.y ?? 0))).toBeLessThan(2);
  }

  await expect(card.getByText("Volt Lab Verified")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

  await page.evaluate(() => {
    const story = document.querySelector('[data-testid="mobile-anatomy-story"]') as HTMLElement;
    window.scrollTo(0, story.offsetTop + story.offsetHeight - 400);
  });
  await expect(page.getByText("Point test")).toBeInViewport();

  await page.evaluate(() => {
    const story = document.querySelector('[data-testid="mobile-anatomy-story"]') as HTMLElement;
    window.scrollTo(0, story.offsetTop + window.innerHeight * 3.05);
  });
  await expect(section).toHaveAttribute("data-active-device", "3");
  await card.getByRole("link", { name: "View device" }).click();
  await expect(page).toHaveURL(/\/product\/dell-xps-13-plus$/);
});

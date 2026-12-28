import { expect, test } from "@playwright/test";

test("landing and catalog render with public navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Loopwear/);
  await expect(page.getByRole("link", { name: "Collection" })).toBeVisible();
  await expect(page.locator("main h1")).toBeVisible();
  await page.getByRole("link", { name: "Collection" }).click();
  await expect(page).toHaveURL(/\/explore/);
  await expect(page.locator("main h1")).toBeVisible();
});

test("public item detail and metadata are reachable", async ({ page }) => {
  await page.goto("/explore");
  const product = page.locator("a[href^='/item/']").first();
  await expect(product).toBeVisible();
  await product.click();
  await expect(page).toHaveURL(/\/item\//);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Loopwear/);
});

test("mobile catalog has no horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/explore");
  const widths = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
});

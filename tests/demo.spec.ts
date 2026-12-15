import { test, expect } from "@playwright/test";

for (const width of [375, 1440]) {
  test(`sample order flow at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL) return route.continue();
      errors.push(url.origin);
      return route.abort();
    });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const demo = page.locator("#demo");
    const checkWidth = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    };
    await checkWidth();
    await expect(demo).toContainText("₹2,000");
    await expect(demo).toContainText("2 × ₹800");
    await expect(demo).toContainText("1 × ₹400");
    await demo.getByLabel("Bakery").focus();
    await page.keyboard.press("ArrowRight");
    await expect(demo.getByLabel("Clothing")).toBeChecked();
    await expect(demo).toContainText("Size M");
    await expect(demo).toContainText("₹1,550");
    await expect(demo).not.toContainText("Chocolate Cake");
    await checkWidth();

    await page.locator(".intro").getByRole("button", { name: "Try a sample" }).click();
    const review = page.getByRole("dialog");
    await expect(review).toContainText("Aisha");
    await review.getByLabel("Clothing").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(review).toContainText("₹2,000");
    await expect(review).toContainText("verify the payment");
    expect(await review.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await review.getByText("Confirm sample").click();
    await expect(review).toContainText("₹2,000 due");
    await review.getByText("Try again").click();
    await expect(review).toContainText("Review a sample");
    await page.keyboard.press("Escape");
    await expect(review).toBeHidden();
    await page.locator(".closing button").click();
    await expect(review).toBeVisible();
    await review.getByLabel("Close sample").click();
    await expect(review).toBeHidden();
    expect(errors).toEqual([]);
  });
}

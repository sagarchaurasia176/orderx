import { test, expect } from "@playwright/test";

for (const width of [375, 1440]) {
  test(`walkthrough loads on demand and plays at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const media: string[] = [];
    page.on("request", request => {
      if (request.url().endsWith(".mp4")) media.push(request.url());
    });
    await page.goto("/");
    await page.getByRole("link", { name: "Watch video" }).click();
    const section = page.locator("#walkthrough");
    const video = section.locator("video");
    await expect(page.locator("#walkthrough + #how")).toHaveCount(1);
    await expect(video).toBeInViewport();
    expect(media).toHaveLength(0);
    const play = section.getByRole("button", { name: /Play OrderX/ });
    await play.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
    await expect(video).toHaveJSProperty("controls", true);
    expect(await video.evaluate((el: HTMLVideoElement) => el.duration)).toBeCloseTo(36, 1);
    await video.evaluate((el: HTMLVideoElement) => el.pause());
    await section.getByText("Video transcript").click();
    await expect(section.getByText(/The balance drops/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

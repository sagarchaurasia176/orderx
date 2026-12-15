import { expect, type BrowserContext, type Page } from "@playwright/test";
import { encode } from "next-auth/jwt";

export async function login(context: BrowserContext, url: string, sub: string, name = "Anika Shah") {
  const value = await encode({
    secret: process.env.ORDERX_TEST_KEY!,
    token: { sub, name, email: name.split(" ")[0].toLowerCase() + "@example.test" },
    maxAge: 600,
  });
  await context.addCookies([{ name: "next-auth.session-token", value, url, httpOnly: true, sameSite: "Lax" }]);
}

export async function checkLayout(page: Page, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (process.env.ORDERX_SCREENS) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: process.env.ORDERX_SCREENS + "/" + name + ".png", fullPage: true });
  }
}

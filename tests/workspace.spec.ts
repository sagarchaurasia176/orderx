import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { login, checkLayout } from "./owner";

const bakery = { name: "Sunday Bakery", category: "Bakery", currency: "INR", timeZone: "Asia/Kolkata", phone: "" };

test("signed-out pages and API reject access, Google callback is local", async ({ page, request, baseURL }) => {
  for (const route of ["/dashboard", "/onboarding", "/settings", "/catalogue"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/signin$/);
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  }
  for (const method of ["GET", "PATCH", "POST"]) {
    expect((await request.fetch("/api/business", { method })).status()).toBe(401);
  }
  const providers = await (await request.get("/api/auth/providers")).json();
  expect(providers.google.callbackUrl).toBe(baseURL + "/api/auth/callback/google");
  await checkLayout(page, "signin");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

for (const width of [375, 1440]) {
  test(`owner setup, persistence, settings and sign-out at ${width}px`, async ({ page, context, baseURL }) => {
    const sub = randomUUID();
    await page.setViewportSize({ width, height: 880 });
    await login(context, baseURL!, sub);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByText("Anika Shah")).toBeVisible();
    await expect(page.getByLabel("Currency")).toHaveValue("INR");
    await expect(page.getByLabel("Time zone")).toHaveValue("Asia/Kolkata");
    await page.getByLabel("Business name").fill(bakery.name);
    await page.getByLabel("Category").selectOption("Bakery");
    await checkLayout(page, "setup-" + width);
    await page.getByRole("button", { name: "Create workspace" }).click();
    await expect(page.getByText("No orders yet")).toBeVisible();
    await expect(page.getByRole("heading", { name: bakery.name })).toBeVisible();
    await checkLayout(page, "dashboard-" + width);
    await page.reload();
    await expect(page.getByText("No orders yet")).toBeVisible();
    await page.getByRole("link", { name: "Settings", exact: true }).click();
    await page.getByLabel("Phone number").fill("123");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("7 to 15");
    await page.getByLabel("Phone number").fill("+91 98765 43210");
    await page.getByLabel("Business name").fill("Sunday Bakes");
    await page.getByLabel("Currency").selectOption("GBP");
    await page.getByLabel("Time zone").selectOption("Europe/London");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved")).toBeVisible();
    await checkLayout(page, "settings-" + width);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(baseURL + "/");
    expect((await context.request.get("/api/business")).status()).toBe(401);
    await login(context, baseURL!, sub);
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("Sunday Bakes")).toBeVisible();
    await expect(page.getByText("Europe/London", { exact: true })).toBeVisible();
  });
}

test("owner isolation, duplicate creation and invalid writes", async ({ browser, context, baseURL }) => {
  const owner = randomUUID();
  await login(context, baseURL!, owner);
  const url = baseURL + "/api/business";
  const headers = { Origin: baseURL! };
  const api = context.request;
  const posts = await Promise.all(Array.from({ length: 5 }, () => api.post(url, { data: bakery, headers })));
  for (const post of posts) expect(post.status()).toBe(200);
  const again = await api.post(url, { data: { ...bakery, name: "Duplicate" }, headers });
  expect((await again.json()).business).toEqual(bakery);
  const second = await browser.newContext();
  try {
    await login(second, baseURL!, randomUUID(), "Sam Patel");
    const other = second.request;
    expect((await (await other.get(url)).json()).business).toBeNull();
    expect((await other.patch(url, { data: bakery, headers })).status()).toBe(404);
    const shop = { ...bakery, name: "Sam Studio", category: "Clothing" };
    expect((await other.post(url, { data: shop, headers })).status()).toBe(200);
    for (const invalid of [{ ownerId: owner }, { businessId: owner }, { _id: owner }, { name: "  " },
      { currency: "XYZ" }, { category: "Invalid" }, { timeZone: "Unknown" }, { name: {} }]) {
      expect((await other.patch(url, { data: { ...shop, ...invalid }, headers })).status()).toBe(400);
    }
    expect((await other.patch(url, { data: bakery, headers: { Origin: "https://example.test" } })).status()).toBe(403);
    expect((await other.patch(url, { data: { ...shop, name: "Sam Clothing" }, headers })).status()).toBe(200);
    expect((await (await other.get(url)).json()).business.name).toBe("Sam Clothing");
    expect((await (await api.get(url)).json()).business).toEqual(bakery);
  } finally {
    await second.close();
  }
});

import { test, expect, type BrowserContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { login, checkLayout } from "./owner";
import type { Product } from "../lib/products/types";

const bakery = { name: "Sunday Bakery", category: "Bakery", currency: "INR", timeZone: "Asia/Kolkata", phone: "" };
const chocolate = {
  name: "Chocolate Cake", category: "Cakes", description: "Dark chocolate sponge with a ganache filling.",
  variants: [
    { label: "500 g", pricePaise: 45000, available: true },
    { label: "1 kg", pricePaise: 80000, available: true },
  ],
};
const vanilla = {
  name: "Vanilla Cake", category: "Cakes",
  variants: [{ label: "500 g", pricePaise: 40000, available: true }],
};

async function setup(context: BrowserContext, base: string) {
  await login(context, base, randomUUID());
  const headers = { Origin: base };
  const response = await context.request.post(base + "/api/business", { headers, data: bakery });
  expect(response.ok()).toBeTruthy();
  return headers;
}

for (const width of [375, 1440]) {
  test(`catalogue create, edit, search, availability and archive at ${width}px`, async ({ page, context, baseURL }) => {
    const headers = await setup(context, baseURL!);
    await page.setViewportSize({ width, height: 920 });
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "Manage catalogue" }).click();
    await expect(page.getByText("Add your first product")).toBeVisible();
    await page.getByRole("button", { name: "Add product" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Product name").fill(chocolate.name);
    await dialog.getByLabel("Category").fill(chocolate.category);
    await dialog.getByLabel("Description").fill(chocolate.description);
    await dialog.getByRole("button", { name: "Add variant" }).click();
    const names = dialog.getByLabel("Variant name");
    const prices = dialog.getByLabel("Price (INR)");
    await names.first().fill("500 g");
    await prices.first().fill("450");
    await names.last().fill("500 G");
    await prices.last().fill("800");
    await dialog.getByText("Save product").click();
    await expect(dialog.getByRole("alert")).toContainText("different name");
    await names.last().fill("1 kg");
    await dialog.getByText("Save product").click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("₹450", { exact: true })).toBeVisible();
    await expect(page.getByText("₹800", { exact: true })).toBeVisible();
    const url = baseURL + "/api/products";
    const original: Product = (await (await context.request.get(url)).json()).products[0];
    const other = await context.request.post(url, { headers, data: vanilla });
    expect(other.status()).toBe(201);
    await page.reload();
    await expect(page.getByText("₹400", { exact: true })).toBeVisible();
    await checkLayout(page, "catalogue-" + width);
    const search = page.getByLabel("Search products");
    await search.fill("1 KG");
    await expect(page.getByText(vanilla.name)).toHaveCount(0);
    await expect(page.getByText(chocolate.name)).toBeVisible();
    await search.fill("nothing here");
    await page.getByText("Clear search").click();
    await page.getByRole("button", { name: "Edit Chocolate Cake" }).click();
    await prices.first().fill("-10");
    await dialog.getByText("Save changes").click();
    await expect(dialog.getByRole("alert")).toContainText("positive price");
    await prices.first().fill("490.75");
    await dialog.getByText("Save changes").click();
    await expect(page.getByText("₹490.75")).toBeVisible();
    const toggle = page.getByRole("switch", { name: "Chocolate Cake 1 kg availability" });
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    await page.reload();
    await expect(toggle).toHaveText("Unavailable");
    await expect(page.getByText("₹490.75")).toBeVisible();
    await expect(page.getByRole("switch", { name: "Chocolate Cake 500 g availability" })).toBeChecked();
    await page.getByRole("button", { name: "Edit Chocolate Cake" }).click();
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await checkLayout(page, "product-editor-" + width);
    await dialog.getByText("Cancel").click();
    await page.getByRole("button", { name: "Archive Chocolate Cake" }).click();
    await dialog.getByRole("button", { name: "Archive product" }).click();
    await expect(page.getByRole("heading", { name: chocolate.name })).toHaveCount(0);
    await page.getByRole("button", { name: /Archived/ }).click();
    await page.getByRole("button", { name: "Restore Chocolate Cake" }).click();
    await expect(page.getByText("Chocolate Cake restored.")).toBeVisible();
    await page.getByRole("button", { name: /Active/ }).click();
    await expect(toggle).not.toBeChecked();
    const result: Product = (await (await context.request.get(url + "/" + original.id)).json()).product;
    expect(result.variants[0]).toEqual({ ...original.variants[0], pricePaise: 49075 });
    expect(result.variants[1]).toEqual({ ...original.variants[1], available: false });
  });
}

test("single price supplies a default variant and rejects stale edits", async ({ context, baseURL }) => {
  const headers = await setup(context, baseURL!);
  const api = context.request;
  const url = baseURL + "/api/products";
  const response = await api.post(url, { headers, data: { name: "Cookie", category: "Biscuits",
    variants: [{ pricePaise: 9050, available: true }] } });
  expect(response.status()).toBe(201);
  const { product } = await response.json();
  expect(product.variants[0].label).toBe("Default");
  const item = url + "/" + product.id;
  const edit = { version: 0, name: "Cookie", category: "Biscuits",
    variants: [{ ...product.variants[0], label: "Single" }, { label: "Box", pricePaise: 60000, available: true }] };
  const saved = await api.put(item, { headers, data: edit });
  expect((await saved.json()).product.variants[0].id).toBe(product.variants[0].id);
  expect((await api.put(item, { headers, data: edit })).status()).toBe(409);
});

test("server rejects invalid prices, duplicate variants, missing sessions and foreign product IDs", async ({ context, browser, baseURL }) => {
  const url = baseURL + "/api/products";
  const api = context.request;
  expect((await api.get(url)).status()).toBe(401);
  expect((await api.post(url, { data: chocolate })).status()).toBe(401);
  await login(context, baseURL!, randomUUID());
  expect((await api.get(url)).status()).toBe(403);
  const headers = await setup(context, baseURL!);
  const first = chocolate.variants[0];
  for (const invalid of [
    { ownerId: "someone" }, { name: " " }, { category: "" }, { variants: [] },
    { variants: [first, { ...first, label: " 500  G " }] },
    { variants: [{ ...first, available: "true" }] }, { variants: [{ ...first, stock: 5 }] },
    ...[-1, 0, 1.1, "40000", Number.MAX_SAFE_INTEGER + 1].map(pricePaise => ({ variants: [{ ...first, pricePaise }] })),
  ]) {
    expect((await api.post(url, { headers, data: { ...chocolate, ...invalid } })).status()).toBe(400);
  }
  expect((await api.post(url, { headers: { Origin: "https://example.test" }, data: vanilla })).status()).toBe(403);
  const { product } = await (await api.post(url, { headers, data: chocolate })).json();
  const item = url + "/" + product.id;
  const guest = await browser.newContext();
  try {
    await setup(guest, baseURL!);
    expect((await (await guest.request.get(url)).json()).products).toEqual([]);
    expect((await guest.request.get(item)).status()).toBe(404);
    expect((await guest.request.patch(item, { headers, data: { version: 0, archived: true } })).status()).toBe(404);
    expect((await guest.request.put(item, { headers, data: { ...vanilla, version: 0 } })).status()).toBe(404);
    const other = await guest.request.post(url, { headers, data: vanilla });
    const foreignVariant = (await other.json()).product.variants[0];
    expect((await api.put(item, { headers, data: { ...chocolate, version: 0, variants: [foreignVariant] } })).status()).toBe(400);
    expect((await (await api.get(item)).json()).product).toEqual(product);
  } finally {
    await guest.close();
  }
});

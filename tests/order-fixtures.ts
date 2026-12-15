import { expect, type BrowserContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { login } from "./owner";
import type { Product } from "../lib/products/types";
import type { Draft, Review } from "../lib/orders/types";

export async function orderFixture(context: BrowserContext, origin: string) {
  await login(context, origin, randomUUID());
  const api = context.request;
  const headers = { Origin: origin };
  const base = origin + "/api";
  const post = (path: string, data: object) => api.post(base + path, { data, headers });
  const patch = (path: string, data: object) => api.patch(base + path, { data, headers });
  const get = (path: string) => api.get(base + path);
  const setup = await post("/business", {
    name: "Sunday Bakery", currency: "INR", timeZone: "Asia/Kolkata", category: "Bakery",
  });
  expect(setup.ok()).toBeTruthy();

  async function create(name: string, pricePaise: number, label: string): Promise<Product> {
    const response = await post("/products", {
      name, category: "Cakes", variants: [{ label, pricePaise, available: true }],
    });
    expect(response.status()).toBe(201);
    return (await response.json()).product;
  }
  const cake = await create("Chocolate Cake", 80000, "1 kg");
  const vanilla = await create("Vanilla Cake", 40000, "500 g");
  const draft: Draft = {
    customer: { name: "Rahul", phone: "9876543210" },
    items: [cake, vanilla].map((product, i) => ({
      productId: product.id, variantId: product.variants[0].id, quantity: i ? 1 : 2,
    })),
    fulfillment: "Pickup", address: "", notes: "Birthday order", dueDate: "", dueTime: "",
  };
  async function review(data: Draft = draft) {
    const result = await post("/orders/preview", data);
    expect(result.status()).toBe(200);
    const { key, signature, quote }: Review = await result.json();
    return { confirmation: { draft: data, key, signature }, quote };
  }
  return { post, patch, get, base, api, headers, draft, cake, vanilla, review };
}

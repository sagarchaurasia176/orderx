import { test, expect } from "@playwright/test";
import { orderFixture } from "./order-fixtures";

test("concurrent confirmation, catalogue snapshots, payments and status rules", async ({ context, baseURL }) => {
  const { post, patch, get, review, api, headers, cake, base } = await orderFixture(context, baseURL!);
  const { quote, confirmation } = await review();
  expect(quote.totalPaise).toBe(200000);
  expect(await (await get("/customers")).json()).toEqual([]);
  const results = await Promise.all([post("/orders", confirmation), post("/orders", confirmation)]);
  for (const result of results) expect(result.status()).toBe(200);
  const order = await results[0].json();
  expect((await results[1].json()).id).toBe(order.id);
  expect((await (await get("/orders")).json()).rows).toHaveLength(1);
  expect((await (await get("/customers")).json())).toHaveLength(1);
  const orderPath = "/orders/" + order.id;
  const update = await api.put(base + "/products/" + cake.id, {
    headers, data: { name: "Changed", category: "Cakes", version: 0,
      variants: [{ ...cake.variants[0], pricePaise: 90000, label: "Large" }] },
  });
  expect(update.status()).toBe(200);
  expect((await (await get(orderPath)).json()).items).toEqual(quote.items);
  expect((await (await post("/orders", confirmation)).json()).id).toBe(order.id);
  for (const amountPaise of [-1, 0, 500.5, 200001]) {
    expect((await patch(orderPath, { version: 0, amountPaise })).status()).toBe(400);
  }
  expect((await patch(orderPath, { version: 0, status: "Ready" })).status()).toBe(400);
  const pay = () => patch(orderPath, { version: 0, amountPaise: 50000 });
  expect((await Promise.all([pay(), pay()])).map(r => r.status()).sort()).toEqual([200, 409]);
  const customer = "/customers/" + order.customer.id;
  expect((await (await get(customer)).json()).customer.balances[0].due).toBe(150000);
  for (const [index, status] of ["Preparing", "Ready", "Completed"].entries()) {
    expect((await patch(orderPath, { status, version: index + 1 })).status()).toBe(200);
  }
  expect((await patch(orderPath, { version: 4, status: "Cancelled" })).status()).toBe(400);
  expect((await (await get(customer)).json()).customer.balances[0].due).toBe(150000);
  expect((await patch(orderPath, { version: 4, amountPaise: 150000 })).status()).toBe(200);
  expect((await (await get(customer)).json()).customer.balances[0].due).toBe(0);
});

test("preview rejects tampering, unavailable items, stale pricing and invalid inputs", async ({ context, baseURL }) => {
  const { post, patch, api, base, headers, get, draft, review, cake } = await orderFixture(context, baseURL!);
  for (const invalid of [
    { items: [] }, { customer: { name: "   " } }, { fulfillment: "Delivery" }, { dueDate: "2027-02-30" },
    { dueTime: "17:00" }, { customer: { id: "unknown", name: "Rahul" } }, { totalPaise: 1 },
    { items: [{ ...draft.items[0], unitPaise: 1 }] }, { items: [draft.items[0], draft.items[0]] },
    ...[-1, 0, 1.5, "2", Number.MAX_SAFE_INTEGER].map(quantity => ({ items: [{ ...draft.items[0], quantity }] })),
  ]) expect((await post("/orders/preview", { ...draft, ...invalid })).status()).toBe(400);
  const { confirmation } = await review();
  expect((await post("/orders", { ...confirmation, draft: { ...draft, notes: "tampered" } })).status()).toBe(409);
  const product = "/products/" + cake.id;
  expect((await api.put(base + product, { headers, data: { name: cake.name, category: cake.category, version: 0,
    variants: [{ ...cake.variants[0], pricePaise: 90000 }] } })).status()).toBe(200);
  expect((await post("/orders", confirmation)).status()).toBe(409);
  const next = await review();
  expect(next.quote.totalPaise).toBe(220000);
  expect((await patch(product, { version: 1, variantId: cake.variants[0].id, available: false })).status()).toBe(200);
  expect((await post("/orders", next.confirmation)).status()).toBe(409);
  expect((await post("/orders/preview", draft)).status()).toBe(409);
  expect((await (await get("/orders")).json()).rows).toEqual([]);
  expect(await (await get("/customers")).json()).toEqual([]);
});

test("explicit customer selection, duplicate names, cancellation and business isolation", async ({ context, baseURL, browser }) => {
  const { post, get, patch, review, draft } = await orderFixture(context, baseURL!);
  const first = await (await post("/orders", (await review()).confirmation)).json();
  const second = await (await post("/orders", (await review()).confirmation)).json();
  expect(first.customer.id).not.toBe(second.customer.id);
  const linked = await review({ ...draft, customer: { id: first.customer.id } });
  expect((await post("/orders", linked.confirmation)).status()).toBe(200);
  const path = "/orders/" + first.id;
  const contact = "/customers/" + first.customer.id;
  expect((await patch(path, { version: 0, amountPaise: 50000 })).status()).toBe(200);
  const cancelled = await (await patch(path, { version: 1, status: "Cancelled" })).json();
  expect(cancelled.payments[0]).toMatchObject({ amountPaise: 50000, recordedAt: expect.any(String) });
  expect((await patch(path, { version: 2, amountPaise: 1 })).status()).toBe(400);
  expect((await (await get(contact)).json()).customer).toMatchObject({ count: 2, balances: [{ currency: "INR", due: 200000 }] });
  expect((await (await get("/orders?status=Cancelled&date=" + first.businessDate)).json()).rows).toHaveLength(1);
  expect((await (await get("/orders?q=" + first.reference)).json()).rows).toHaveLength(1);
  expect((await (await get("/orders?q=rahul")).json()).rows).toHaveLength(3);
  const guest = await browser.newContext();
  try {
    const other = await orderFixture(guest, baseURL!);
    expect((await other.get(contact)).status()).toBe(404);
    expect((await other.get(path)).status()).toBe(404);
    expect((await other.patch(path, { version: 2, status: "Preparing" })).status()).toBe(404);
    expect((await other.post("/orders/preview", draft)).status()).toBe(409);
    expect((await other.post("/orders/preview", { ...other.draft, customer: { id: first.customer.id } })).status()).toBe(404);
    expect(await (await other.get("/customers")).json()).toEqual([]);
  } finally { await guest.close(); }
});

import { test, expect } from "@playwright/test";
import { createConnection } from "mongoose";
import { randomUUID } from "node:crypto";
import { orderFixture } from "./order-fixtures";
import { checkLayout } from "./owner";
import { bounds, buckets } from "../lib/reports/period";
import { localDay } from "../lib/orders/format";
import type { Order } from "../lib/orders/types";

type Shop = Awaited<ReturnType<typeof orderFixture>>;
const input = (question: string, ai = true) => ({ question, ai, requestId: randomUUID() });
const path = "/orders/ask";

async function example(shop: Shop, customerId?: string, delivery = false): Promise<Order> {
  const { confirmation } = await shop.review({ ...shop.draft,
    customer: customerId ? { id: customerId } : shop.draft.customer,
    ...(delivery ? { fulfillment: "Delivery", address: "Sample road", dueTime: "17:00",
      dueDate: bounds(localDay(new Date().toISOString(),"Asia/Kolkata"), "tomorrow").start } : {}),
  });
  const order = await (await shop.post("/orders",confirmation)).json();
  const paid = await shop.patch("/orders/" + order.id, { version: 0, amountPaise: 50000 });
  expect(paid.status()).toBe(200);
  return paid.json();
}

test("business-local calendars include DST, Monday weeks and year rollover", () => {
  expect(localDay("2026-12-31T18:31Z","Asia/Kolkata")).toBe("2027-01-01");
  expect(bounds("2027-01-01","week").start).toBe("2026-12-28");
  expect(bounds("2024-03-01","last_month").end).toBe("2024-02-29");
  expect(buckets("2026-03-09","Daily").map(b => b.start).slice(-3)).toEqual(["2026-03-07","2026-03-08","2026-03-09"]);
  expect(buckets("2027-01-01","Monthly")[0].start).toBe("2026-08-01");
  expect(buckets("2027-01-01","Weekly").at(-2)?.end).toBe("2026-12-27");
});

for (const width of [375,1440]) {
  test("Day 4 amounts agree on dashboard and in Ask OrderX at " + width, async ({ page,context,baseURL }) => {
    const shop = await orderFixture(context,baseURL!);
    await example(shop);
    await page.setViewportSize({ width,height: 950 });
    await page.goto("/dashboard");
    const cards = page.locator(".report-cards dd");
    await expect(cards).toHaveText(["₹2,000","₹500","₹1,500","1","1","1"]);
    await expect(page.locator(".sales-chart strong")).toHaveText("₹2,000");
    for (const label of ["Weekly","Monthly","Daily"]) {
      await page.getByRole("button",{ name: label, exact: true }).click();
      await expect(page.locator(".chart-bars button")).toHaveCount(label === "Monthly" ? 6 : 7);
      await expect(page.locator(".chart-value")).toContainText("₹2,000");
    }
    await page.getByRole("button",{ name: "Ask OrderX" }).click();
    const box = page.getByLabel("Ask about your business");
    const submit = page.getByRole("button",{ name: "Ask",exact: true });
    for (const [question,expected] of [["Sales","₹2,000"],["How much did I collect today?","₹500"],
       ["Outstanding balances","₹1,500"],["How much is Rahul yet to pay?","₹1,500"]]) {
      await box.fill(question);
      await submit.click();
      await expect(page.locator(".ask-answer")).toContainText(expected);
      await expect(page.locator(".ask-answer")).toContainText("Eden AI");
    }
    await expect(page.locator(".usage")).toContainText("16 of 20");
    await checkLayout(page,"reports-" + width);
    await box.fill("New order: 2 chocolate cakes");
    await submit.click();
    await expect(page.getByLabel("Customer message",{ exact: true })).toHaveValue("2 chocolate cakes");
    await expect(page.getByLabel("Customer message",{ exact: true })).toBeFocused();
    expect((await (await shop.get("/orders")).json()).rows).toHaveLength(1);
  });
}

test("delivery queue, product units, repeat customers, completed balances and cancelled receipts", async ({ page,context,baseURL }) => {
  const shop = await orderFixture(context,baseURL!);
  const first = await example(shop);
  const delivery = await example(shop,first.customer.id,true);
  const cancelled = await example(shop,first.customer.id,true);
  for (const [i,status] of ["Preparing","Ready","Completed"].entries()) {
    expect((await shop.patch("/orders/" + first.id,{ status, version: i + 1 })).ok()).toBeTruthy();
  }
  expect((await shop.patch("/orders/" + cancelled.id,{ version: 1, status: "Cancelled" })).ok()).toBeTruthy();
  await page.goto("/dashboard");
  await expect(page.locator(".report-cards dd")).toHaveText(["₹4,000","₹1,000","₹3,000","2","1","1"]);
  await expect(page.locator(".analytics .notice")).toContainText("₹500");
  await expect(page.locator(".scheduled li")).toHaveCount(1);
  await expect(page.locator(".scheduled")).toContainText(delivery.reference);
  await expect(page.locator(".report-ranks")).toContainText("4 units");
  await expect(page.locator(".report-ranks")).toContainText("2 orders");
  await checkLayout(page,"reports-active");
  for (const [question,expected] of [["Best sellers","Chocolate Cake × 4"],["Order count","2 orders"],["Open orders","1 awaiting"],
    ["How much is Rahul yet to pay?","₹3,000"],["Collections this week","₹500"]]) {
    const { answer } = await (await shop.post(path,input(question))).json();
    expect(answer.text).toContain(expected);
  }
  const { answer } = await (await shop.post(path,input("Upcoming deliveries"))).json();
  expect(answer.links).toHaveLength(1);
  expect(answer.links[0].href).toBe("/orders/" + delivery.id);
});

test("only owner-scoped reports, disambiguated names, never write", async ({ context, browser, request, baseURL }) => {
  const other = await browser.newContext();
  try {
    const a = await orderFixture(context,baseURL!);
    const b = await orderFixture(other,baseURL!);
    const first = await example(a);
    const second = await example(a);
    expect((await request.post(a.base + path,{data:input("Sales")})).status()).toBe(401);
    expect((await a.api.post(a.base + path,{data:input("Sales")})).status()).toBe(403);
    for (const data of [{ ownerId:"other" },{ tool:"sales" },{ question: "x".repeat(301) },{ question: { $ne: 0 } }]) {
      expect((await a.post(path,{ ...input("Sales"), ...data })).status()).toBe(400);
    }
    const q = input("How much is Rahul yet to pay?");
    const response = await a.post(path,q);
    expect(response.headers()["cache-control"]).toContain("no-store");
    const { answer } = await response.json();
    expect(answer.title).toBe("Which customer?");
    expect(answer.links.map((l: { href: string }) => l.href).sort()).toEqual([first,second].map(o => "/customers/" + o.customer.id).sort());
    expect((await (await b.post(path,q)).json()).answer.title).toBe("No matching customer");
    expect((await (await b.post(path,input("Sales"))).json()).answer.text).toContain("₹0");
    const change = await (await a.post(path,input("Cancel order " + first.reference))).json();
    expect(change.answer.text).toContain("No changes");
    expect(change.remaining).toBe(19);
    for (const q of ["Dangerous","Fake amount","Unknown name"]) {
      const result = await (await a.post(path,input(q))).json();
      expect(result.answer.title).toContain("supported");
      expect(result.remaining).toBe(19);
    }
    expect((await (await a.get("/orders/" + first.id)).json()).version).toBe(first.version);
  } finally { await other.close(); }
});

test("drafting and questions share quota, retry IDs, timeout recovery and local reports", async ({ context,baseURL }) => {
  const shop = await orderFixture(context,baseURL!);
  const q = input("Sales");
  const first = await (await shop.post(path,q)).json();
  expect(first.remaining).toBe(19);
  expect(await (await shop.post(path,q)).json()).toEqual(first);
  expect((await shop.post("/orders/message",{ message:"Sales",requestId:q.requestId })).status()).toBe(409);
  const failed = await (await shop.post(path,input("Sales today"))).json();
  expect(failed.source).toContain("Local report");
  expect(failed.remaining).toBe(19);
  const local = await (await shop.post(path,input("Order count",false))).json();
  expect(local.remaining).toBe(19);
  await Promise.all(Array.from({length:18},() => shop.post(path,input("Sales"))));
  const last = await shop.post("/orders/message",{ message:"Kal 2 chocolate cake chahiye",requestId:randomUUID() });
  expect((await last.json()).remaining).toBe(0);
  const limit = await (await shop.post(path,input("Sales"))).json();
  expect(limit.source).toContain("limit reached");
  expect(limit.remaining).toBe(0);
});

test("a payment across midnight is collected separately from the original sale, currencies stay separate", async ({ page,context,baseURL }) => {
  const shop = await orderFixture(context,baseURL!);
  const order = await example(shop);
  const today = localDay(new Date().toISOString(),"Asia/Kolkata");
  const yesterday = bounds(today,"yesterday").start;
  // Use the isolated Playwright database only. Kolkata midnight is 18:30 UTC.
  const db = await createConnection("mongodb://127.0.0.1:31871/orderx_test").asPromise();
  try {
    const orders = db.collection<{ _id: string; createdAt: string; businessDate: string; payments: Order["payments"] }>("orders");
    const result = await orders.updateOne({ _id: order.id }, { $set: {
      createdAt: yesterday + "T18:29:00.000Z", businessDate: yesterday,
      "payments.0.recordedAt": yesterday + "T18:31:00.000Z",
    } });
    expect(result.matchedCount).toBe(1);
  } finally { await db.close(); }
  const sales = await (await shop.post(path,input("Sales today",false))).json();
  expect(sales.answer.text).toContain("₹0 in sales");
  expect(sales.answer.text).toContain("Collected ₹500");
  const before = await (await shop.post(path,input("Sales yesterday",false))).json();
  expect(before.answer.text).toContain("₹2,000 in sales");
  expect(before.answer.text).toContain("Collected ₹0");
  expect((await shop.patch("/business",{ name:"Sunday Bakery", currency:"GBP", timeZone:"Asia/Kolkata", category:"Bakery" })).ok()).toBeTruthy();
  await example(shop,order.customer.id);
  await page.goto("/dashboard");
  await expect(page.locator(".report-cards dd").first()).toContainText("₹2,000 INR");
  await expect(page.locator(".report-cards dd").first()).toContainText("£2,000 GBP");
  await expect(page.locator(".sales-chart strong")).toHaveText("£2,000");
  await page.getByLabel("Sales currency").selectOption("INR");
  await expect(page.locator(".sales-chart strong")).toHaveText("₹2,000");
  await expect(page.locator(".chart-value")).toContainText("₹0");
});

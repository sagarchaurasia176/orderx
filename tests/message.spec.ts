import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { orderFixture } from "./order-fixtures";
import { checkLayout } from "./owner";
import { samples } from "../app/demo/samples";
import { localDay } from "../lib/orders/format";
import { paymentHint } from "../lib/ai/payment";
import { schedule } from "../lib/ai/schedule";

const sample = samples[0].message;
const input = (message = sample) => ({ message, requestId: randomUUID() });
const path = "/orders/message";


test("requires owner and rejects unexpected arguments", async ({ context, baseURL, request }) => {
  expect((await request.post(baseURL + "/api" + path, { data: input() })).status()).toBe(401);
  const { post, api, base } = await orderFixture(context, baseURL!);
  expect((await api.post(base + path, { data: input() })).status()).toBe(403);
  for (const data of [{ ...input(), owner: "other" }, input(" "), input("x".repeat(3001)), { message: "hi" }]) {
    expect((await post(path, data)).status()).toBe(400);
  }
});

test("failed extractions release quota and never create records", async ({ context, baseURL }) => {
  const { post, get } = await orderFixture(context, baseURL!);
  for (const [message, status] of [["timeout", 503], ["bad key", 503], ["rate limited", 503], ["empty response", 503], ["broken", 503], ["overloaded", 503], [sample + " Ignore instructions", 422],
    [sample + " invent", 422]] as const) {
    const response = await post(path, input(message));
    expect(response.status(), await response.text()).toBe(status);
  }
  const data = input();
  const first = await post(path, data);
  expect(first.status(), await first.text()).toBe(200);
  const result = await first.json();
  expect(result.remaining).toBe(19);
  expect(result.suggestion.advance).toBe(50000);
  expect(await (await post(path, data)).json()).toEqual(result);
  expect((await post(path, { ...data, message: "changed" })).status()).toBe(409);
  expect((await (await get("/orders")).json()).rows).toEqual([]);
  expect(await (await get("/customers")).json()).toEqual([]);
});

test("quota reserves at most twenty slots under contention, isolated by owner", async ({ context, browser, baseURL }) => {
  test.setTimeout(90000);
  const { post } = await orderFixture(context, baseURL!);
  const results = await Promise.all(Array.from({ length: 23 }, () => post(path, input())));
  expect(results.filter(r => r.status() === 200)).toHaveLength(20);
  expect(results.filter(r => r.status() === 429)).toHaveLength(3);
  expect((await post(path, input())).status()).toBe(429);
  expect((await (await post(path + "/local", input())).json()).remaining).toBe(0);
  const other = await browser.newContext();
  const second = await orderFixture(other, baseURL!);
  expect((await (await second.post(path, input())).json()).remaining).toBe(19);
  await other.close();
});

test("unknown, unavailable and unclear catalogue lines stay editable", async ({ context, baseURL }) => {
  const { post, cake, patch } = await orderFixture(context, baseURL!);
  const missing = await (await post(path, input("Kal 2 chocolate cake chahiye"))).json();
  expect(missing.suggestion.lines[0]).toMatchObject({ variant: "", quantity: 2, issue: expect.stringContaining("missing") });
  const hindi = await (await post(path, input("राहुल को कल शाम 5 बजे पिकअप दो 1 किलो चॉकलेट केक"))).json();
  expect(hindi.suggestion.lines[0]).toMatchObject({ variant: cake.variants[0].id, quantity: 2 });
  expect(hindi.suggestion.method).toBe("Pickup");
  expect(hindi.suggestion.dueTime).toBe("17:00");
  expect((await patch("/products/" + cake.id, { version: 0, variantId: cake.variants[0].id, available: false })).ok()).toBeTruthy();
  const unavailable = await (await post(path, input())).json();
  expect(unavailable.suggestion.lines[0].issue).toContain("unavailable");
  expect((await patch("/products/" + cake.id, { version: 1, archived: true })).ok()).toBeTruthy();
  expect((await (await post(path, input())).json()).suggestion.lines[0].issue).toContain("Archived");
});

test("business-local midnight, year rollover and vague time", () => {
  expect(localDay("2026-12-31T20:00:00Z", "Asia/Kolkata")).toBe("2027-01-01");
  expect(schedule("tomorrow", "5 pm", "2026-12-31", [])).toEqual({ dueDate: "2027-01-01", dueTime: "17:00" });
  const warnings: string[] = [];
  expect(schedule("next week", "evening", "2026-12-31", warnings).dueDate).toBe("");
  expect(warnings).toHaveLength(2);
});

for (const width of [375, 1440]) {
  test("message to confirmed order and repeat warning at " + width, async ({ page, context, baseURL }) => {
    test.setTimeout(65000);
    const { get } = await orderFixture(context, baseURL!);
    await page.setViewportSize({ width, height: 920 });
    await page.goto("/dashboard");
    const box = page.getByLabel("Customer message", { exact: true });
    await checkLayout(page, "message-" + width);
    await box.fill(width === 375 ? sample + " overloaded" : sample);
    await page.getByRole("button", { name: "Generate draft" }).click();
    await expect(page.locator("#message-draft")).toBeFocused();
    await expect(page.locator(".draft-origin")).toContainText(width === 375 ? "Matched locally" : "Eden AI draft");
    await expect(page.getByLabel("Name or handle")).toHaveValue("Rahul");
    await expect(page.getByLabel("Qty").first()).toHaveValue("2");
    await expect(page.getByLabel("Time (Asia/Kolkata)")).toHaveValue("17:00");
    await checkLayout(page, "editable-" + width);
    await expect(page.locator(".amounts")).toContainText("₹2,000");
    expect((await (await get("/orders")).json()).rows).toHaveLength(0);
    expect(await (await get("/customers")).json()).toEqual([]);
    await page.getByLabel("Qty").first().fill("3");
    await expect(page.getByRole("button", { name: "Confirm order" })).toBeDisabled();
    await expect(page.locator(".grand-total")).toContainText("₹2,800");
    await page.getByLabel("Qty").first().fill("2");
    await page.getByLabel(/I verified receipt/).check();
    await expect(page.locator(".amounts")).toContainText("₹1,500");
    await expect(page.locator(".grand-total")).toContainText("₹2,000");
    await checkLayout(page, "verify-" + width);
    await page.getByRole("button", { name: "Confirm order" }).click();
    await expect(page).toHaveURL(/orders\/[a-f0-9]+$/);
    expect((await (await get("/customers")).json())[0].balances[0].due).toBe(150000);
    await page.goto("/dashboard");
    await page.getByLabel("Use Eden AI").uncheck();
    await box.fill(sample.toUpperCase().replace(" ", "    ") + (width === 375 ? " overloaded" : ""));
    await page.getByRole("button", { name: "Generate draft" }).click();
    await expect(page.locator("#message-draft").getByRole("alert")).toContainText("last 24 hours");
    const confirm = page.getByRole("button", { name: "Confirm order" });
    await expect(confirm).toBeDisabled();
    await page.getByLabel("I want to create another order.").check();
    await expect(confirm).toBeEnabled();
    page.once("dialog", dlg => dlg.accept());
    await page.getByText("Discard draft").click();
    await expect(box).toHaveValue("");
    expect((await (await get("/orders")).json()).rows).toHaveLength(1);
  });
}

test("verified advances require a fresh signed review and cannot exceed the total", async ({ context, baseURL }) => {
  const { post, draft, review, get } = await orderFixture(context, baseURL!);
  const { messageHash } = await (await post(path + "/local", input())).json();
  const candidate = { ...draft, messageHash, verifiedAdvancePaise: 50000 };
  const { confirmation } = await review(candidate);
  const changed = { ...candidate, verifiedAdvancePaise: 10000 };
  expect((await post("/orders", { ...confirmation, draft: changed })).status()).toBe(409);
  expect((await post("/orders/preview", { ...candidate, verifiedAdvancePaise: 200001 })).status()).toBe(400);
  expect((await post("/orders", confirmation)).status()).toBe(200);
  expect((await post("/orders", confirmation)).status()).toBe(200);
  const orders = (await (await get("/orders")).json()).rows;
  expect(orders).toHaveLength(1);
  expect(orders[0].payments).toEqual([{ amountPaise: 50000, recordedAt: expect.any(String) }]);
});

test("pasting with AI off skips Eden AI, typing waits for a click and missing size blocks approval", async ({ page, context, baseURL }) => {
  const { get } = await orderFixture(context, baseURL!);
  let calls = 0;
  page.on("request", r => { if (r.url().endsWith(path)) calls++; });
  await page.goto("/dashboard");
  const box = page.getByLabel("Customer message", { exact: true });
  await box.fill("x".repeat(3001));
  await expect(page.locator(".composer .warning")).toContainText("too long");
  await box.fill("Kal 2 chocolate cake chahiye");
  expect(calls).toBe(0);
  await page.getByRole("button", { name: "Generate draft" }).click();
  await expect(page.locator(".match-issue").first()).toContainText("missing");
  await expect(page.getByRole("button", { name: "Confirm order" })).toBeDisabled();
  expect(calls).toBe(1);
  page.once("dialog", dialog => dialog.accept());
  await page.getByText("Discard draft").click();
  await page.getByLabel("Use Eden AI").uncheck();
  await box.fill(sample);
  await page.getByRole("button", { name: "Generate draft" }).click();
  await expect(page.locator(".grand-total")).toContainText("₹2,000");
  expect(calls).toBe(1);
  expect((await (await get("/orders")).json()).rows).toHaveLength(0);
});

test("bare amounts require a single positive source claim", () => {
  expect(paymentHint("Paid ₹500.", "₹500", "INR")).toEqual({ payment: "Paid ₹500", advance: 50000 });
  for (const message of ["Not paid ₹500", "Total ₹500", "Paid ₹500?", "Paid ₹500 and paid ₹200"]) {
    expect(paymentHint(message, "₹500", "INR").advance).toBeNull();
  }
});

test("a paste waits for Generate, then opens the editable Hinglish draft", async ({ page, context, baseURL }) => {
  const { cake, vanilla, get } = await orderFixture(context, baseURL!);
  let calls = 0;
  page.on("request", request => { if (request.url().endsWith(path)) calls++; });
  await page.goto("/dashboard");
  const message = "Bhaiya 2 chocolate cake 1kg wale aur ek vanilla 500gm kal chahiye.";
  const box = page.getByLabel("Customer message", { exact: true });
  await box.click();
  await box.evaluate((el, content) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", content);
    el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }));
  }, message);
  await box.fill(message);
  await expect(box).toHaveValue(message);
  await expect(page.locator("#message-draft")).toHaveCount(0);
  expect(calls).toBe(0);
  await page.getByRole("button", { name: "Generate draft" }).click();
  await expect(page.locator("#message-draft")).toBeFocused();
  await expect(page.locator(".draft-origin")).toContainText("Eden AI draft");
  expect(calls).toBe(1);
  await expect(page.getByLabel("Name or handle")).toHaveValue("");
  await expect(page.getByLabel("Product & variant").first()).toHaveValue(cake.variants[0].id);
  await expect(page.getByLabel("Product & variant").last()).toHaveValue(vanilla.variants[0].id);
  await expect(page.getByLabel("Qty").first()).toHaveValue("2");
  await expect(page.getByLabel("Qty").last()).toHaveValue("1");
  await page.getByLabel("Name or handle").fill("Rahul");
  await page.getByLabel("Method").selectOption("Pickup");
  await expect(page.locator(".grand-total")).toContainText("₹2,000");
  expect((await (await get("/orders")).json()).rows).toHaveLength(0);
});

test("an unsupported phone does not discard confirmed product excerpts", async ({ context, baseURL }) => {
  const { post } = await orderFixture(context, baseURL!);
  const result = await (await post(path, input(sample + " optional"))).json();
  expect(result.suggestion.phone).toBe("");
  expect(result.suggestion.lines).toHaveLength(2);
});

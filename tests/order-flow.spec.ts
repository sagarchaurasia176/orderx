import { expect, test } from "@playwright/test";
import { orderFixture } from "./order-fixtures";
import { checkLayout } from "./owner";

test("new screens and APIs require an owner", async ({ page, request }) => {
  for (const path of ["/orders", "/orders/new", "/customers"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/signin$/);
  }
  for (const path of ["/api/orders", "/api/orders/unknown", "/api/customers", "/api/customers/unknown"]) {
    expect((await request.get(path)).status()).toBe(401);
  }
  expect((await request.post("/api/orders/preview", { data: {} })).status()).toBe(401);
  expect((await request.post("/api/orders", { data: {} })).status()).toBe(401);
});

for (const width of [375, 1440]) {
  test(`manual order, payment, customer and cancellation at ${width}px`, async ({ page, context, baseURL }) => {
    test.setTimeout(60000);
    page.setDefaultTimeout(10000);
    const { cake, vanilla, get } = await orderFixture(context, baseURL!);
    await page.setViewportSize({ width, height: 940 });
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "New order" }).click();
    await page.getByLabel("Name or handle").fill("Rahul");
    await page.getByLabel("Phone").fill("9876543210");
    await page.getByLabel("Product & variant").first().selectOption(cake.variants[0].id);
    await page.getByLabel("Qty").first().fill("2");
    await page.getByRole("button", { name: "Add item" }).click();
    await page.getByLabel("Product & variant").last().selectOption(vanilla.variants[0].id);
    await page.getByLabel("Method").selectOption("Delivery");
    await page.getByLabel("Delivery address").fill("12 Garden Lane");
    await page.getByLabel("Due date").fill("2026-12-21");
    await page.getByLabel("Time (Asia/Kolkata)").fill("17:00");
    await page.getByLabel("Notes").fill("Birthday order");
    await checkLayout(page, "draft-" + width);
    await page.getByRole("button", { name: "Review order" }).click();
    await expect(page.getByText("₹2,000", { exact: true })).toBeVisible();
    await expect(page.getByText(/12 Garden Lane/)).toBeVisible();
    await page.getByRole("button", { name: "Edit draft" }).click();
    await expect(page.getByLabel("Name or handle")).toHaveValue("Rahul");
    await page.getByLabel("Method").selectOption("Pickup");
    await page.getByRole("button", { name: "Review order" }).click();
    await expect(page.locator(".fulfillment").getByText("Pickup", { exact: true })).toBeVisible();
    await checkLayout(page, "review-order-" + width);
    await page.getByRole("button", { name: "Confirm order" }).click();
    await expect(page.getByText("Unpaid", { exact: true })).toBeVisible();
    const reference = await page.locator("h1").innerText();
    await page.getByLabel(/Amount received/).fill("500");
    await page.getByLabel("I verified this payment.").check();
    await page.getByRole("button", { name: "Record payment" }).click();
    await expect(page.getByText("Partially paid")).toBeVisible();
    await page.getByRole("button", { name: "Mark Preparing" }).click();
    await expect(page.getByRole("button", { name: "Mark Ready" })).toBeVisible();
    await page.reload();
    await expect(page.getByText("₹1,500", { exact: true })).toBeVisible();
    await checkLayout(page, "order-" + width);
    await page.getByRole("link", { name: /Customer history/ }).click();
    await expect(page.locator(".customer-title").getByText("₹1,500", { exact: true })).toBeVisible();
    await expect(page.getByRole("table").getByText("₹1,500", { exact: true })).toBeVisible();
    await checkLayout(page, "history-" + width);
    await page.getByRole("link", { name: "New order" }).click();
    await expect(page.getByLabel("Customer record")).not.toHaveValue("");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Discard draft" }).click();
    await expect(page).toHaveURL(/\/orders$/);
    await page.getByPlaceholder("Order ID, customer or phone").fill(reference);
    await page.getByLabel("Status").selectOption("Preparing");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("Rahul")).toBeVisible();
    await checkLayout(page, "orders-" + width);
    await page.getByText("Rahul").click();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(page.getByText("Reconciliation needed")).toBeVisible();
    await expect(page.getByText("Payment history")).toBeVisible();
    await expect(page.getByRole("button", { name: "Record payment" })).toHaveCount(0);
    await page.getByRole("link", { name: "Customers", exact: true }).click();
    await page.getByLabel("Find customers").fill("rahul");
    await expect(page.getByRole("row", { name: /Rahul/ }).locator(".record-clear")).toHaveText("₹0");
    expect((await (await get("/orders")).json()).rows).toHaveLength(1);
    expect(await (await get("/customers")).json()).toHaveLength(1);
  });
}

import { test, expect, type Page } from "@playwright/test";
import { Workbook } from "exceljs";
import { checkLayout } from "./owner";
import { orderFixture } from "./order-fixtures";
import { manyRecords } from "./records-fixture";

async function download(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link",{ name:"Download Excel" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^OrderX-.+\.xlsx$/);
  const book = new Workbook();
  await book.xlsx.readFile(await file.path());
  const sheet = book.worksheets[0];
  expect(sheet.views[0].state).toBe("frozen");
  expect(sheet.autoFilter).toBeTruthy();
  return sheet;
}

test("10,000 records stay paged, scroll within the table and export across all pages", async ({page,context,baseURL}) => {
  test.setTimeout(180000);
  const cleanup = await manyRecords(context,baseURL!);
  try {
    for (const kind of ["customers","catalogue","orders"]) {
      await page.setViewportSize({width:1440,height:950});
      await page.goto("/"+kind);
      const rows = page.locator(".records-table tbody tr");
      await expect(rows).toHaveCount(25);
      await expect(page.locator(".record-footer")).toContainText("1–25 of 10,000");
      await checkLayout(page,"table-"+kind);
      await page.setViewportSize({width:375,height:875});
      await checkLayout(page,"table-mobile-"+kind);
      const scroll = page.locator(".record-scroll");
      const info = await scroll.evaluate(el => {
        el.scrollLeft = 240;
        el.scrollTop = 210;
        const head = el.querySelector("thead th")!.getBoundingClientRect();
        const cell = el.querySelector("tbody th")!.getBoundingClientRect();
        const rect = el.getBoundingClientRect();
        return [el.scrollLeft,el.scrollTop,Math.round(head.top-rect.top),Math.round(cell.left-rect.left)];
      });
      expect(info).toEqual([240,210,0,0]);
      await page.setViewportSize({width:1440,height:950});
      await page.getByRole("button",{name:"Last page"}).click();
      await expect(page.locator(".record-footer")).toContainText("9,976–10,000");
      await page.getByLabel("Records per page").selectOption("100");
      await expect(rows).toHaveCount(100);
      const go = page.getByLabel("Go to page");
      await go.fill("3");
      await go.press("Enter");
      await expect(page.locator(".record-footer")).toContainText("201–300");
      const sheet = await download(page);
      expect(sheet.rowCount).toBe(10001);
      if (kind==="customers") {
        expect(sheet.getCell("A2").value).toBe("Aarav Shah");
        expect(sheet.getCell("B2").value).toBe("09876500000");
        expect(sheet.getCell("G2").value).toBe(320);
        expect(sheet.getCell("A10001").value).toBe("Zoya 09999");
        await page.getByRole("button",{name:"Payment pending"}).click();
        await expect(page.locator(".record-due")).toHaveCount(100);
        await page.getByLabel("Find customers").fill("Aarav");
        await expect(rows).toHaveCount(1);
        expect((await download(page)).rowCount).toBe(2);
        await page.getByRole("button",{name:"No balance"}).click();
        await expect(page.getByText("No matching customers")).toBeVisible();
      } else if (kind==="catalogue") {
        expect(sheet.getCell("D2").value).toBe(420);
        await page.getByLabel("Search products").fill("Zest 09999");
        await expect(rows).toHaveCount(1);
        expect((await download(page)).getCell("A2").value).toBe("Zest 09999");
      } else {
        await page.getByLabel("Status").selectOption("Cancelled");
        await page.getByRole("button",{ name:"Apply" }).click();
        await expect(page.locator(".stage").first()).toHaveText("Cancelled");
        const cancelled = await download(page);
        expect(cancelled.getCell("I2").value).toBe(0);
        expect(cancelled.getCell("J2").value).toBe(0);
        expect(cancelled.getCell("K2").value).toBeGreaterThan(0);
      }
    }
  } finally { await cleanup(); }
});

test("exports require login, preserve text and isolate business and archive filters", async ({page,context,baseURL,request,browser}) => {
  const api = "/api/records/";
  for (const kind of ["customers","orders","catalogue"]) {
    expect((await request.get(api+kind+"?excel=1")).status()).toBe(401);
  }
  const shop = await orderFixture(context,baseURL!);
  const { confirmation } = await shop.review({ ...shop.draft, customer:{name:"=1+2",phone:"+919876543210"} });
  const order = await (await shop.post("/orders",confirmation)).json();
  await page.goto("/dashboard");
  await page.getByRole("link",{ name:"View outstanding records" }).click();
  await expect(page.getByRole("button",{ name:"Payment pending" })).toHaveAttribute("aria-pressed","true");
  const sheet = await download(page);
  expect(sheet.getCell("A2").value).toBe("=1+2");
  expect(sheet.getCell("B2").value).toBe("+919876543210");
  expect(sheet.getCell("G2").value).toBe(2000);
  const other = await browser.newContext();
  try {
    const guest = await orderFixture(other,baseURL!);
    const doc = await guest.get("/records/orders?excel=1&customer="+order.customer.id);
    expect(doc.headers()["cache-control"]).toContain("no-store");
    const book = new Workbook();
    await book.xlsx.load(new Uint8Array(await doc.body()).buffer);
    expect(book.worksheets[0].rowCount).toBe(1);
    expect((await (await guest.get("/records/customers?page=1&ownerId=other")).json()).total).toBe(0);
  } finally { await other.close(); }
  await shop.patch("/products/"+shop.cake.id,{ version:0,archived:true });
  await page.goto("/catalogue");
  expect((await download(page)).getCell("A2").value).toBe("Vanilla Cake");
  await page.getByRole("button",{ name:/Archived/ }).click();
  await expect(page.getByRole("button",{name:/Restore/})).toBeVisible();
  expect((await download(page)).getCell("A2").value).toBe("Chocolate Cake");
});

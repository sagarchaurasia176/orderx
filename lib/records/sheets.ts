import "server-only";
import type { Owner } from "@/lib/auth";
import { exportProducts } from "@/lib/products/store";
import { exportCustomers } from "@/lib/customers/read";
import { exportOrders, type Filters } from "@/lib/orders/read";
import { balance } from "@/lib/orders/balance";
import type { ListQuery } from "./page";
import type { Sheet } from "./workbook";

export function catalogueSheet(owner: Owner, query: ListQuery, currency: string): Sheet {
  async function* rows() {
    for await (const product of exportProducts(owner,query)) {
      for (const variant of product.variants) {
        yield [product.name, product.category, variant.label, variant.pricePaise/100, currency,
          product.archived ? "Archived" : variant.available ? "Available" : "Unavailable",
          product.description, product.id, variant.id];
      }
    }
  }
  return { name: "Catalogue", rows: rows(), columns: [
    ["Product",32], ["Category",22], ["Variant",22], ["Unit price",16,true], ["Currency",14],
    ["Availability",18], ["Description",52], ["Product ID",40], ["Variant ID",40],
  ] };
}

export function customerSheet(owner: Owner, query: ListQuery): Sheet {
  async function* rows() {
    for await (const customer of exportCustomers(owner,query)) {
      for (const b of customer.balances) {
        yield [customer.name, customer.phone || "", b.count, b.currency, b.sales/100, b.paid/100,
          b.due/100, b.reconciliation/100, customer.id];
      }
    }
  }
  return { name: "Customers", rows: rows(), columns: [
    ["Customer",32], ["Phone",23], ["Orders",13], ["Currency",14], ["Sales",18,true],
    ["Collected",18,true], ["Outstanding",18,true], ["Cancelled receipts",24,true], ["Customer ID",40],
  ] };
}

export function orderSheet(owner: Owner, filters: Filters, customerId?: string): Sheet {
  async function* rows() {
    for await (const order of exportOrders(owner,filters,customerId)) {
      const { due, paid, label, reconcile } = balance(order);
      yield [order.reference, order.businessDate, order.customer.name, order.customer.phone || "", order.status,
        order.fulfillment, order.currency, order.totalPaise/100, reconcile ? 0 : paid/100,
        due/100, reconcile ? paid/100 : 0, label, order.customer.id];
    }
  }
  return { name: "Orders", rows: rows(), columns: [
    ["Reference",22], ["Order date",17], ["Customer",32], ["Phone",23], ["Order status",18],
    ["Method",16], ["Currency",14], ["Order total",17,true], ["Collected",17,true],
    ["Outstanding",18,true], ["Cancelled receipts",24,true], ["Payment status",28], ["Customer ID",40],
  ] };
}

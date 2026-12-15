import "server-only";
import type { Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { findCustomer } from "@/lib/customers/read";
import { readProductsById } from "@/lib/products/store";
import { OrderError, positive } from "./errors";
import type { Draft, Quote } from "./types";

export async function priceDraft(owner: Owner, business: Details, draft: Draft, newCustomerId: string) {
  const customer = "id" in draft.customer
    ? await findCustomer(owner, draft.customer.id)
    : { id: newCustomerId, ...draft.customer };
  if (!customer) throw new OrderError("Customer not found.", 404);

  const products = await readProductsById(owner, draft.items.map(line => line.productId));
  const byId = new Map(products.map(product => [product.id, product]));
  const versions: number[] = [];
  let totalPaise = 0;
  const items = draft.items.map(line => {
    const product = byId.get(line.productId);
    const variant = product?.variants.find(v => v.id === line.variantId);
    if (!product || product.archived || !variant?.available) {
      throw new OrderError("An item is unavailable. Refresh the catalogue and review the order again.", 409);
    }
    versions.push(product.version);
    const linePaise = positive(variant.pricePaise * line.quantity, "Item total is too large.");
    totalPaise = positive(totalPaise + linePaise, "Order total is too large.");
    return { ...line, name: product.name, variant: variant.label, unitPaise: variant.pricePaise, linePaise };
  });
  if ((draft.verifiedAdvancePaise ?? 0) > totalPaise) {
    throw new OrderError("The verified advance exceeds the order total. Check the payment.");
  }
  const quote: Quote = {
    ...draft, customer: { id: customer.id, name: customer.name, phone: customer.phone },
    items, totalPaise, currency: business.currency, timeZone: business.timeZone,
  };
  return { quote, versions };
}

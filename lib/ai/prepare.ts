import type { Product } from "../products/types";
import { paymentHint } from "./payment";
import { digits } from "./aliases";
import { matchLine } from "./match";
import { schedule } from "./schedule";
import type { Extraction } from "./schema";
import type { Suggestion } from "./types";

export function prepare(data: Extraction, products: Product[], today: string, currency: string, message: string): Suggestion {
  const warnings: string[] = [];
  const method = /deliver|डिलीवर|डिलीवरी|भेज|bhej/i.test(data.method) ? "Delivery" :
    /pick[\s-]?up|collect|पिकअप|ले ज|लेने|lene|le ja/i.test(data.method) ? "Pickup" : "";
  if (!method) warnings.push("Choose pickup or delivery.");
  if (!data.name) warnings.push("Enter a customer name or select a customer.");
  if (method === "Delivery" && !data.address) warnings.push("Add the delivery address.");
  const seen = new Set<string>();
  const lines = data.items.map(item => {
    const line = matchLine(item, products);
    if (line.variant && seen.has(line.variant)) {
      line.issue = "Repeated variant. Combine the quantities and remove the extra line.";
      line.variant = "";
    }
    if (line.variant) seen.add(line.variant);
    if (!line.quantity) line.issue += " Check the quantity.";
    return line;
  });
  return {
    name: data.name, phone: digits(data.phone), address: data.address, notes: data.notes, method,
    ...schedule(data.date, data.time, today, warnings), lines, warnings,
    ...paymentHint(message, data.payment, currency),
  };
}

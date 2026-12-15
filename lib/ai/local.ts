import { productPattern } from "./aliases";
import { adjacent, explicitSchedule } from "./source";
import type { Product } from "../products/types";
import type { Extraction } from "./schema";

export function localExtract(message: string, products: Product[]): Extraction {
  const names = new Set(products.map(p => p.name));
  const shortNames = new Set([...names].filter(name => / cake$/i.test(name)).map(name => name.slice(0,-5).trim()).filter(Boolean));
  const items: Extraction["items"] = [];
  const claimed: [number, number][] = [];
  for (const name of [...new Set([...names, ...shortNames])].sort((a,b) => b.length - a.length)) {
    if (items.length >= 25) break;
    const re = productPattern(name);
    for (const match of message.matchAll(re)) {
      const start = match.index, end = start + match[0].length;
      if (claimed.some(([a,b]) => a < end && b > start)) continue;
      const details = adjacent(message, start, end);
      if (!names.has(name) && !details.variant) continue;
      claimed.push([start,end]);
      items.push({ product: match[0], ...details });
      if (items.length >= 25) break;
    }
  }
  return {
    items,
    name: /^([\p{L}\p{M} @.-]{1,80})\s+here\b/iu.exec(message)?.[1] || "",
    ...explicitSchedule(message),
    payment: "",
    address: "", phone: "", notes: "",
  };
}

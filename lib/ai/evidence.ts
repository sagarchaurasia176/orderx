import { productPattern } from "./aliases";
import { adjacent, explicitSchedule } from "./source";
import { extractionSchema, type Extraction } from "./schema";
import { OrderError } from "../orders/errors";

const empty = [0, 0];

// Keep only literal source offsets, so a retry can reuse its quota slot
// without storing customer messages. Missing optional facts stay editable.
export function evidence(message: string, output: unknown) {
  const parsed = extractionSchema.safeParse(output);
  const invalid = new OrderError("Couldn’t verify the items in this message. Check the draft manually.", 422);
  if (!parsed.success || !parsed.data.items.length) throw invalid;

  function span(value: string) {
    if (!value) return empty;
    const start = message.toLowerCase().indexOf(value.toLowerCase());
    if (start < 0) return empty;
    return [start, start + value.length];
  }

  // A model can copy a real size or number from the wrong line. Only
  // accept non-adjacent details from the same short phrase as this item.
  function detail(value: string, source: number[], isCount = false) {
    if (!value) return empty;
    let start = message.indexOf(value);
    while (start >= 0) {
      const before = message.slice(0, start);
      const after = message.slice(start + value.length);
      const end = start + value.length;
      const gap = end <= source[0] ? message.slice(end, source[0]) : message.slice(source[1], start);
      const separate = gap.length > 40 || /[,;.!?+&\n।]|\b(?:and|aur|or|plus)\b|और/iu.test(gap)
        || locations.some(({ range: [a,b] }) => a !== source[0] && a < Math.max(source[0],end) && b > Math.min(source[1],start));
      const partOfNumber = /(?:[₹$£€-]\s*|\d[.,:])$/.test(before);
      const time = /^\s*(?:(?:am|pm|baje)\b|बजे|:\d)/i.test(after);
      const weight = /^\s*(?:kg|kgs|kilos?|g|gm|gms|grams?|ml|l|litres?)\b|^\s*(?:किलो|ग्राम)/i.test(after);
      if (!separate && (end <= source[0] || start >= source[1]) &&
          !(isCount && (partOfNumber || time || weight)) && !/[\p{L}\p{M}\p{N}]$/u.test(before) &&
          !/^[\p{L}\p{M}\p{N}]|^[.,]\d/u.test(after)) {
        return [start, start + value.length];
      }
      start = message.indexOf(value, start + 1);
    }
    return empty;
  }

  const { name, phone, method, address, date, time, notes, payment, items } = parsed.data;
  const used = new Set<number>();
  const locations = items.map(({ product, variant, quantity }) => {
    const pattern = productPattern(product);
    const found = [...message.matchAll(pattern)].find(match => !used.has(match.index));
    if (!found) throw invalid;
    used.add(found.index);
    return { range: [found.index, found.index + found[0].length], variant, quantity };
  });
  const rows = locations.map(({ range: source, variant, quantity }) => {
    const nearby = adjacent(message, source[0], source[1]);
    return [source, nearby.variant ? span(nearby.variant) : detail(variant, source),
      nearby.quantity ? span(nearby.quantity) : detail(quantity, source, true)];
  });
  const schedule = explicitSchedule(message);
  const fields = [name, phone, schedule.method || method, address, schedule.date || date, schedule.time || time, notes, payment];
  return [fields.map(span), ...rows];
}

export type Spans = ReturnType<typeof evidence>;

export function restore(message: string, spans: Spans): Extraction {
  const [info, ...lines] = spans.map(row => row.map(([a,b]) => message.slice(a,b)));
  const [name, phone, method, address, date, time, notes, payment] = info;
  return { name, phone, method, address, date, time, notes, payment,
    items: lines.map(([product, variant, quantity]) => ({ product, variant, quantity })) };
}

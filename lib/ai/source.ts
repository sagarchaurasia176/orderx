import { digits } from "./aliases";

const counts: Record<string, number> = {
  a: 1, an: 1, one: 1, ek: 1, एक: 1, two: 2, do: 2, दो: 2, three: 3, teen: 3, तीन: 3,
  four: 4, chaar: 4, char: 4, चार: 4, five: 5, paanch: 5, panch: 5, पांच: 5, पाँच: 5,
  six: 6, छह: 6, seven: 7, सात: 7, eight: 8, आठ: 8, nine: 9, नौ: 9, ten: 10, दस: 10,
};

export function count(raw: string) {
  const key = digits(raw).trim().toLowerCase().replace(/(\d)\s*(?:pcs?|pieces?|x|×)$/,"$1");
  const n = /^\d+$/.test(key) ? Number(key) : counts[key];
  return Number.isSafeInteger(n) && n > 0 ? n : "";
}

const size = String.raw`(?:[0-9०-९]+(?:\.[0-9०-९]+)?\s*(?:kilograms?|kilos?|kgs?|grams?|gms?|g|ml|l|किलोग्राम|किलो|ग्राम)|(?:size\s+)?(?:XS|S|M|L|XL|XXL))`;
const sizeBefore = new RegExp("(?:^|\\s)(" + size + ")$", "iu");
const sizeAfter = new RegExp("^(" + size + ")(?![\\p{L}\\p{M}\\p{N}])", "iu");

// Prefer nearby literal evidence to a model's conversion of “two” into “2”.
// Remove the weight before looking for a count so “1 kg” never means one cake.
export function adjacent(message: string, start: number, end: number) {
  const before = message.slice(0, start).trimEnd();
  const after = message.slice(end).trimStart();
  const prefixSize = sizeBefore.exec(before)?.[1] || "";
  const suffixSize = sizeAfter.exec(after)?.[1] || "";
  const prefix = before.slice(0, before.length - prefixSize.length).trimEnd();
  const token = /(?:^|\s)([\p{L}\p{M}]+|\p{N}+)\s*(?:pcs?|pieces?|x|×)?$/iu.exec(prefix)?.[1] ?? "";
  const quantity = count(token) && !/[₹$£€]\s*$/u.test(prefix.slice(0,prefix.lastIndexOf(token))) ? token : "";
  return { quantity, variant: prefixSize || suffixSize };
}

function only(message: string, re: RegExp) {
  const candidates = message.match(re);
  return candidates?.length === 1 ? candidates[0] : "";
}

export function explicitSchedule(message: string) {
  return {
    method: only(message, /\bpick[\s-]?up\b|\bdelivery\b|डिलीवरी|पिकअप/gi),
    date: only(message, /\b(?:tomorrow|today|tmrw|kal|aaj)\b|(?<![\p{L}\p{M}])(?:कल|आज)(?![\p{L}\p{M}])|\d{4}-\d\d-\d\d/giu),
    time: only(message, /\b\d{1,2}(?::\d\d)?\s*(?:am|pm)\b|(?:सुबह|शाम|रात|subah|shaam|sham|raat)\s*[0-9०-९]{1,2}(?::[0-9०-९]{2})?\s*(?:बजे|baje)/gi),
  };
}

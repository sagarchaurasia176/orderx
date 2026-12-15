import type { Product } from "../products/types";

export function digits(text: string) {
  return text.normalize("NFKC").replace(/[०-९]/g, n => String(n.charCodeAt(0) - 2406));
}

const synonyms = [
  ["chocolate", "choco", "चॉकलेट", "चॉक्लेट", "चाकलेट"],
  ["vanilla", "वनीला", "वैनिला", "वेनिला", "वैनीला"],
  ["cake", "cakes", "केक"],
];
const words = new Map(synonyms.flatMap(group => group.map(word => [word, group] as const)));

function canonical(text: string) {
  return digits(text).toLowerCase().trim().split(/\s+/).map(part => words.get(part)?.[0] ?? part).join(" ");
}

// Match the original script even when the model translates a known term.
// All other words are literal. Catalogue labels cannot supply regex operators.
export function productPattern(text: string) {
  const parts = text.trim().toLowerCase().split(/\s+/).map(part => {
    const group = words.get(part);
    if (group) return "(?:" + group.join("|") + ")";
    return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  });
  return new RegExp("(?<![\\p{L}\\p{M}\\p{N}])" + parts.join("\\s+") + "s?(?![\\p{L}\\p{M}\\p{N}])", "giu");
}

export function sizeKey(text: string) {
  const key = digits(text).trim().toLowerCase().replace(/^size\s+/,"")
    .replace(/किलो(?:ग्राम)?|kilograms?|kilos?|kgs?\b/g, "kg")
    .replace(/ग्राम|grams?|gms?\b/g, "g").replace(/\s+/g," ");
  const weight = /^(\d+(?:\.\d{1,3})?)\s*(kg|g)$/.exec(key);
  if (weight) return Number(weight[1]) * (weight[2] === "kg" ? 1000 : 1) + "g";
  return key.replace(/(\d) (ml|l)\b/g, "$1$2");
}

// A one-letter spelling error can suggest a product, never silently select one.
function closeWord(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length,b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  return a.slice(i+1) === b.slice(i+1) || a.slice(i+1) === b.slice(i) || a.slice(i) === b.slice(i+1);
}

export function candidates(raw: string, products: Product[]) {
  const name = canonical(raw);
  const exact = products.filter(p => canonical(p.name) === name);
  if (exact.length) return { matches: exact, suggestion: false };
  const plural = products.filter(p => {
    const key = canonical(p.name);
    return name === key + "s" || name + "s" === key;
  });
  if (plural.length) return { matches: plural, suggestion: false };

  const words = name.split(" ");
  const abbreviated = products.filter(p => canonical(p.name).startsWith(name + " "));
  if (abbreviated.length) {
    const omittedCake = abbreviated.length === 1 && canonical(abbreviated[0].name) === name + " cake";
    return { matches: abbreviated, suggestion: !omittedCake };
  }
  const matches = products.filter(p => {
    const parts = canonical(p.name).split(" ");
    return parts.length === words.length && parts.every((part, i) => closeWord(part, words[i]));
  });
  return { matches, suggestion: true };
}

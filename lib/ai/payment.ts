import { toPaise } from "../products/types";
import { digits } from "./aliases";

// A bare amount from the model is insufficient. Recover a single explicit
// payment statement from the source and leave verification to the owner.
export function paidExcerpt(message: string) {
  const claims = [...message.matchAll(/\bpaid\s*(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?(?![\d,]|\.\d)/gi)];
  if (claims.length !== 1) return "";
  const match = claims[0];
  const before = message.slice(0, match.index).split(/[.!?\n]/).pop() ?? "";
  const after = message.slice(match.index + match[0].length);
  if (/\b(?:not|never|haven.t|hasn.t|unpaid|nahi|nhi|if|will|be|have you)\b|नहीं/i.test(before)
      || /^\s*(?:\?|pending|later|tomorrow|nahi|नहीं)/i.test(after)) return "";
  return match[0];
}

export function paymentHint(message: string, excerpt: string, currency: string) {
  const literal = paidExcerpt(message);
  const payment = literal && (!excerpt || literal.includes(excerpt) || excerpt.includes(literal))
    ? literal : excerpt;
  const unknown = { payment, advance: null };
  if (currency !== "INR" || !/(?:\bpaid\b|sent|transferred|bhej|diye|दिए|दिया|भेज|भुगतान)/i.test(payment)) return unknown;
  if (/\bpaid\b/i.test(payment) && !literal) return unknown;
  if (/\b(?:not|unpaid|never|haven.t|nahi|nhi)\b|नहीं/i.test(payment)) return unknown;
  const match = digits(payment).match(/^(?:[^\d$€£]*?)(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)[^\d.,$€£]*[.]?$/i);
  return { payment, advance: match ? toPaise(match[1]) : null };
}

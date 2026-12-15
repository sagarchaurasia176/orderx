import { count } from "./source";
import { candidates, sizeKey } from "./aliases";
import type { Product } from "../products/types";
import type { Extraction } from "./schema";
import type { SuggestedLine } from "./types";

export function matchLine(line: Extraction["items"][number], products: Product[]): SuggestedLine {
  const description = [line.product, line.variant].filter(Boolean).join(" · ");
  const quantity = count(line.quantity);
  const missing = (issue: string): SuggestedLine => ({ description, quantity, issue, variant: "" });
  const { matches, suggestion } = candidates(line.product, products);
  if (matches.length !== 1) return missing(matches.length ? "Multiple matches. Choose the product." : "No catalogue match. Choose a product.");
  const product = matches[0];
  if (product.archived) return missing("Archived product. Choose an alternative.");
  if (suggestion) return missing("Did you mean " + product.name + "? Choose the product to confirm.");
  const size = sizeKey(line.variant);
  const choices = product.variants.filter(v => sizeKey(v.label) === size);
  const variant = !size && product.variants.length === 1 && product.variants[0].label === "Default"
    ? product.variants[0] : choices.length === 1 ? choices[0] : undefined;
  if (!variant) return missing(size ? "Unknown size or variant. Check the catalogue." : "Size or variant missing. Choose one.");
  if (!variant.available) return missing("This variant is unavailable. Choose an alternative.");
  return { variant: variant.id, quantity, description, issue: "" };
}

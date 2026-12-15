import type { Customer } from "../orders/types";

export type SuggestedLine = { variant: string; quantity: number | ""; description: string; issue: string };
export type Suggestion = {
  name: string; phone: string; method: "" | "Pickup" | "Delivery"; address: string; notes: string;
  dueDate: string; dueTime: string; lines: SuggestedLine[]; warnings: string[];
  payment: string; advance: number | null;
};
export type Option = { productId: string; variantId: string; label: string; price: number };
export type Prepared = {
  suggestion: Suggestion;
  options: Option[];
  contacts: Customer[];
  remaining: number | null;
  messageHash: string;
  duplicate: boolean;
};

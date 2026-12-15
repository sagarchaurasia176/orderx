import "server-only";
import { randomUUID } from "node:crypto";
import type { Product, ProductDetails, Variant } from "./types";

export class ProductError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function fields(value: unknown, allowed: string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => !allowed.includes(key))) {
    throw new ProductError("Unexpected product fields.");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, field: string, limit: number, optional = false) {
  if (optional && value === undefined) return "";
  if (typeof value !== "string" || (!optional && !value.trim()) || value.trim().length > limit) {
    throw new ProductError(`Enter a valid ${field} of up to ${limit} characters.`);
  }
  return value.trim();
}

export function validateProduct(input: unknown, existing?: Product): ProductDetails {
  const data = fields(input, ["name", "category", "description", "variants"]);
  const name = text(data.name, "product name", 100);
  const category = text(data.category, "category", 60);
  const description = text(data.description, "description", 600, true);
  if (!Array.isArray(data.variants) || !data.variants.length) {
    throw new ProductError("Add at least one price.");
  }

  const simple = data.variants.length === 1;
  const labels = new Set<string>();
  const ids = new Set<string>();
  const variants = data.variants.map((entry): Variant => {
    const row = fields(entry, ["id", "label", "pricePaise", "available"]);
    const label = text(row.label, "variant name", 60, simple) || "Default";
    const key = label.normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
    if (labels.has(key)) throw new ProductError("Each variant needs a different name.");
    labels.add(key);
    if (typeof row.pricePaise !== "number" || !Number.isSafeInteger(row.pricePaise) || row.pricePaise < 1) {
      throw new ProductError("Enter a positive price with up to two decimal places.");
    }
    if (typeof row.available !== "boolean") throw new ProductError("Choose an availability status.");
    const id = row.id === undefined ? randomUUID() : row.id;
    if (typeof id !== "string" || ids.has(id) ||
        (row.id !== undefined && !existing?.variants.some(v => v.id === id))) {
      throw new ProductError("Invalid variant ID.");
    }
    ids.add(id);
    return { id, label, pricePaise: row.pricePaise, available: row.available };
  });
  return { name, category, description, variants };
}

export function validateChange(input: unknown, product: Product): Partial<ProductDetails> & { archived?: boolean } {
  const data = fields(input, ["archived", "variantId", "available"]);
  if (typeof data.archived === "boolean" && Object.keys(data).length === 1) {
    return { archived: data.archived };
  }
  const { available, variantId } = data;
  if ("archived" in data || typeof available !== "boolean" ||
      !product.variants.some(v => v.id === variantId)) throw new ProductError("Invalid availability change.");
  if (product.archived) throw new ProductError("Restore this product before changing it.", 409);
  return { variants: product.variants.map(v => v.id === variantId ? { ...v, available } : v) };
}

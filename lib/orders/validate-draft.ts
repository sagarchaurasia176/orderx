import { fields, OrderError, positive } from "./errors";
import type { Draft } from "./types";

function text(input: unknown, label: string, max: number, required = false) {
  if (input === undefined && !required) return "";
  if (typeof input !== "string" || (required && !input.trim()) || input.trim().length > max) {
    throw new OrderError(`Enter a valid ${label} (up to ${max} characters).`);
  }
  return input.trim();
}

function customer(input: unknown): Draft["customer"] {
  const value = fields(input, ["name", "phone", "id"]);
  if ("id" in value) {
    if (Object.keys(value).length !== 1) throw new OrderError("Choose one existing customer or create a new one.");
    return { id: text(value.id, "customer ID", 64, true) };
  }
  const name = text(value.name, "customer name or handle", 100, true);
  const phone = text(value.phone, "phone number", 24);
  if (phone && (!/^\+?[0-9 ()-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))) {
    throw new OrderError("Use 7 to 15 digits for the phone number or leave it blank.");
  }
  return { name, phone };
}

export function validateDraft(input: unknown): Draft {
  const data = fields(input, ["customer", "items", "fulfillment", "address", "dueDate", "dueTime", "notes", "messageHash", "verifiedAdvancePaise"]);
  const fulfillment = data.fulfillment;
  if (fulfillment !== "Pickup" && fulfillment !== "Delivery") throw new OrderError("Choose pickup or delivery.");
  const address = text(data.address, "delivery address", 500, fulfillment === "Delivery");
  const dueDate = text(data.dueDate, "due date", 10);
  const dueTime = text(data.dueTime, "due time", 5);
  if (dueDate && (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !Number.isFinite(Date.parse(dueDate)) ||
    new Date(dueDate).toISOString().slice(0, 10) !== dueDate)) throw new OrderError("Choose a valid due date.");
  if (dueTime && (!dueDate || !/^([01]\d|2[0-3]):[0-5]\d$/.test(dueTime))) {
    throw new OrderError("Choose a due date and a valid time.");
  }
  if (!Array.isArray(data.items) || !data.items.length) throw new OrderError("Add an available item.");
  const selected = new Set<string>();
  const items = data.items.map(input => {
    const line = fields(input, ["productId", "variantId", "quantity"]);
    const productId = text(line.productId, "product", 64, true);
    const variantId = text(line.variantId, "variant", 64, true);
    if (selected.has(variantId)) throw new OrderError("Combine repeated variants into one quantity.");
    selected.add(variantId);
    return { productId, variantId, quantity: positive(line.quantity, "Use a positive whole quantity.") };
  });
  const messageHash = text(data.messageHash, "message reference", 64);
  if (messageHash && !/^[a-f0-9]{64}$/.test(messageHash)) throw new OrderError("Invalid message reference.");
  const advance = data.verifiedAdvancePaise;
  if (advance !== undefined && !messageHash) throw new OrderError("Check the message before verifying an advance.");
  return {
    ...(messageHash && { messageHash }),
    ...(advance !== undefined && { verifiedAdvancePaise: positive(advance, "Invalid advance.") }),
    customer: customer(data.customer), items, fulfillment, address: fulfillment === "Delivery" ? address : "",
    dueDate, dueTime, notes: text(data.notes, "notes", 1000),
  };
}

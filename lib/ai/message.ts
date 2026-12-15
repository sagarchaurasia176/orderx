import "server-only";
import { createHmac } from "node:crypto";
import type { Owner } from "../auth";
import type { Details } from "../business/details";
import { customers } from "../customers/read";
import { Orders } from "../orders/model";
import { OrderError } from "../orders/errors";
import { orderOptions } from "../orders/options";
import { listProducts } from "../products/store";
import { evidence, restore } from "./evidence";
import { edenConfigured, extractWithEden } from "./eden";
import { localExtract } from "./local";
import { prepare } from "./prepare";
import { requestSchema, type Extractor } from "./schema";
import type { Prepared } from "./types";
import { remaining, usageDay, withSlot } from "./usage";

function digest(owner: Owner, kind: string, value: string) {
  return createHmac("sha256", process.env.NEXTAUTH_SECRET!)
    .update(JSON.stringify([owner.id, kind, value])).digest("hex");
}

export async function messageDraft(owner: Owner, business: Details, input: unknown,
  mode: "local" | "eden", extract: Extractor = extractWithEden): Promise<Prepared> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) throw new OrderError("Enter a message of up to 3,000 characters.");
  const { message, requestId } = parsed.data;
  const products = await listProducts(owner);
  const options = orderOptions(products);
  if (!options.length) throw new OrderError("Add an available product to your catalogue first.", 422);
  const { day, id } = usageDay(owner.id, business.timeZone);
  const normalized = message.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  const messageHash = digest(owner, "order-message", normalized);
  const requestHash = digest(owner, "eden-extract", message);
  if (mode === "eden" && !edenConfigured()) {
    throw new OrderError("Eden AI isn’t configured. Use local matching or enter the order manually.", 503);
  }
  const extracted = mode === "local" ? localExtract(message, products) :
    restore(message, await withSlot(id, requestId, requestHash, async () => {
      try {
        return evidence(message, await extract(message));
      } catch (error) {
        if (error instanceof OrderError) throw error;
        const status = error && typeof error === "object" && "status" in error ? error.status : null;
        const reason = status === 429 || status === 503 ? "Eden AI is busy." :
          status === 401 || status === 402 || status === 403 || status === 404 ? "Check your Eden AI key and model." :
          "Eden AI couldn’t prepare this draft.";
        throw new OrderError(reason + " Try local matching or enter the order manually.", 503);
      }
    }));
  const suggestion = prepare(extracted, products, day, business.currency, message);
  if (mode === "local") {
    suggestion.warnings.unshift("Local matching may miss shorthand. Compare every item with the original message.");
    if (!suggestion.lines.length) suggestion.lines.push({ variant: "", quantity: "", description: "Items", issue: "No exact matches. Add each item manually." });
  }
  const [contacts, count, duplicate] = await Promise.all([
    customers(owner), remaining(id).catch(() => null),
    Orders.exists({ ownerId: owner.id, messageHash, createdAt: { $gte: new Date(Date.now() - 86400000).toISOString() } }),
  ]);
  return { suggestion, options, contacts: contacts.map(({id,name,phone}) => ({id,name,phone})),
    remaining: count, messageHash, duplicate: !!duplicate };
}

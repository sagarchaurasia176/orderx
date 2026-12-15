import "server-only";
import { createHash, createHmac, randomUUID } from "node:crypto";
import mongoose from "mongoose";
import type { Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { connect } from "@/lib/db";
import { fields, OrderError } from "./errors";
import { localDay } from "./format";
import { Orders, publicOrder } from "./model";
import { priceDraft } from "./pricing";
import { validateDraft } from "./validate-draft";
import type { Draft, Review } from "./types";

// Sign the exact server quote. Confirmation re-prices it instead of accepting client totals.
async function review(owner: Owner, business: Details, draft: Draft, key: string): Promise<Review> {
  const { quote, versions } = await priceDraft(owner, business, draft, key);
  const signature = createHmac("sha256", process.env.NEXTAUTH_SECRET!)
    .update(JSON.stringify(["order-preview", owner.id, key, quote, versions])).digest("hex");
  return { quote, key, signature };
}

export function previewOrder(owner: Owner, business: Details, input: unknown) {
  return review(owner, business, validateDraft(input), randomUUID());
}

export async function confirmOrder(owner: Owner, business: Details, input: unknown) {
  const { key, signature, draft: raw } = fields(input, ["draft", "key", "signature"]);
  if (typeof key !== "string" || !/^[a-f0-9-]{36}$/.test(key) || typeof signature !== "string") {
    throw new OrderError("Preview the order before confirming it.");
  }
  const draft = validateDraft(raw);
  // The unique _id index makes retries for the same owner and review key converge.
  const id = createHash("sha256").update(JSON.stringify([owner.id, key])).digest("hex").slice(0, 32);
  const requestHash = createHash("sha256").update(JSON.stringify([draft, signature])).digest("hex");
  await connect();

  const existing = async () => {
    const record = await Orders.findOne({ ownerId: owner.id, _id: id }).lean();
    if (!record) return null;
    if (record.requestHash !== requestHash) throw new OrderError("This review was already confirmed.", 409);
    return publicOrder(record);
  };
  const prior = await existing();
  if (prior) return prior;
  const latest = await review(owner, business, draft, key);
  if (latest.signature !== signature) {
    throw new OrderError("Order details or catalogue prices changed. Review the updated order before confirming.", 409);
  }
  const createdAt = new Date().toISOString();
  try {
    const { verifiedAdvancePaise, ...snapshot } = latest.quote;
    const record = await Orders.create({
      ...snapshot,
      payments: verifiedAdvancePaise ? [{ amountPaise: verifiedAdvancePaise, recordedAt: createdAt }] : [], _id: id, ownerId: owner.id, requestHash,
      reference: "OX-" + id.slice(0, 12).toUpperCase(), status: "Confirmed",
      createdAt, businessDate: localDay(createdAt, business.timeZone),
    });
    return publicOrder(record.toObject());
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      const winner = await existing();
      if (winner) return winner;
    }
    throw error;
  }
}

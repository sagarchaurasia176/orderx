import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import { randomUUID } from "node:crypto";
import { connect } from "../db";
import { OrderError } from "../orders/errors";
import { localDay } from "../orders/format";


const limit = 20;
type Slot = { id: string; digest: string; lease: string; until?: Date; spans?: unknown };
type Day = { _id: string; expires: Date; slots: Slot[] };
const slot = new Schema<Slot>({
  id: String, digest: String, lease: String, until: Date,
  spans: { type: Schema.Types.Mixed, default: undefined },
}, { _id: false });
const schema = new Schema<Day>({
  _id: String,
  expires: { type: Date, expires: 0 },
  slots: { type: [slot], default: [] },
}, { versionKey: false });
const Usage: Model<Day> = mongoose.models.AiUsage || mongoose.model("AiUsage", schema);

export function usageDay(ownerId: string, zone: string) {
  const day = localDay(new Date().toISOString(), zone);
  return { id: ownerId + ":" + day, day };
}

export async function remaining(id: string) {
  await connect();
  const doc = await Usage.findById(id).lean();
  return limit - (doc?.slots.filter(s => !s.until || s.until.getTime() > Date.now()).length ?? 0);
}

// Single-document conditional reservation across all AI tasks and server instances.
export async function withSlot<T>(id: string, requestId: string, digest: string, run: () => Promise<T>) {
  await connect();
  const now = Date.now();
  try {
    await Usage.updateOne({ _id: id }, { $setOnInsert: {
      expires: new Date(now + 3 * 86400000), slots: [],
    } }, { upsert: true });
  } catch (error) {
    if (!(error instanceof mongoose.mongo.MongoServerError && error.code === 11000)) throw error;
  }
  await Usage.updateOne({ _id: id }, { $pull: { slots: { until: { $lte: new Date(now) } } } });
  const lease = randomUUID();
  const result = await Usage.updateOne({
    _id: id, "slots.id": { $ne: requestId }, ["slots." + (limit - 1)]: { $exists: false },
  }, { $push: { slots: { id: requestId, digest, lease, until: new Date(now + 60000) } } });
  if (!result.modifiedCount) {
    const prev = (await Usage.findById(id).lean())?.slots.find(s => s.id === requestId);
    if (!prev) throw new OrderError("Today’s 20 AI requests are used. Enter the order manually or try after midnight.", 429);
    if (prev.digest !== digest) throw new OrderError("Use a new request for an edited message.", 409);
    if (!prev.spans) throw new OrderError("This request is in progress. Retry in a moment.", 409);
    // The signed digest binds the operation and exact input to this replay.
    return prev.spans as T;
  }
  try {
    const spans = await run();
    const saved = await Usage.updateOne({ _id: id, "slots.lease": lease },
      { $set: { "slots.$.spans": spans }, $unset: { "slots.$.until": 1 } });
    if (!saved.modifiedCount) throw new Error("Reservation expired");
    return spans;
  } catch (error) {
    await Usage.updateOne({ _id: id }, { $pull: { slots: { lease } } });
    throw error;
  }
}

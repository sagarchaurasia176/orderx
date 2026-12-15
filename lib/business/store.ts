import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import { connect } from "@/lib/db";
import { storageFailure } from "@/lib/storage/diagnostics";
import type { Owner } from "@/lib/auth";
import { categories, currencies, type Details } from "./details";

export const zones = [...new Set(["Asia/Kolkata", "UTC", ...Intl.supportedValuesOf("timeZone")])].sort();

type Business = Details & { _id: string; ownerName: string; ownerEmail: string };

// Google's stable subject is the MongoDB primary key. The built-in unique
// _id index enforces one business per owner even on simultaneous requests.
const schema = new Schema<Business>({
  _id: { type: String, required: true },
  ownerName: { type: String, required: true },
  ownerEmail: { type: String, required: true },
  name: { type: String, required: true, maxlength: 100 },
  category: { type: String, required: true, enum: categories },
  phone: { type: String, default: "" },
  currency: { type: String, required: true, enum: currencies },
  timeZone: { type: String, required: true },
}, { versionKey: false, bufferCommands: false });

const Businesses: Model<Business> = mongoose.models.Business || mongoose.model("Business", schema);

function publicDetails({ name, category, phone, currency, timeZone }: Business): Details {
  return { name, category, phone, currency, timeZone };
}

export async function readBusiness(owner: Owner) {
  try {
    await connect();
    const record = await Businesses.findById(owner.id).lean();
    return record ? publicDetails(record) : null;
  } catch (error) {
    console.error("orderx-db:business-read", storageFailure(error));
    throw error;
  }
}

export async function writeBusiness(owner: Owner, details: Details, create: boolean) {
  await connect();
  const fields = { ...details, ownerName: owner.name, ownerEmail: owner.email };
  try {
    const record = await Businesses.findOneAndUpdate(
      { _id: owner.id },
      create ? { $setOnInsert: fields } : { $set: fields },
      { upsert: create, returnDocument: "after", runValidators: true },
    ).lean();
    return record ? publicDetails(record) : null;
  } catch (error) {
    if (create && error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      return readBusiness(owner);
    }
    throw error;
  }
}

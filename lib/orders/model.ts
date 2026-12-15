import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import { stages, type Order } from "./types";

type StoredOrder = Omit<Order, "id"> & { _id: string; ownerId: string; requestHash: string; messageHash?: string };

const required = { type: String, required: true };
const amount = { type: Number, required: true, min: 1, validate: Number.isSafeInteger };
const line = new Schema({
  productId: required, variantId: required, name: required, variant: required,
  quantity: amount, unitPaise: amount, linePaise: amount,
}, { _id: false });
const payment = new Schema({ amountPaise: amount, recordedAt: required }, { _id: false });

// A customer and the order that creates them are one document, including on standalone MongoDB.
const schema = new Schema<StoredOrder>({
  _id: required, ownerId: required, reference: required, requestHash: required, messageHash: String,
  customer: { type: new Schema({ id: required, name: required, phone: String }, { _id: false }), required: true },
  items: { type: [line], required: true },
  totalPaise: amount, currency: required, timeZone: required,
  fulfillment: { type: String, enum: ["Pickup", "Delivery"], required: true },
  address: String, dueDate: String, dueTime: String, notes: String,
  status: { type: String, enum: [...stages], required: true },
  payments: { type: [payment], default: [] },
  version: { type: Number, required: true, default: 0 },
  createdAt: required, businessDate: required,
}, { versionKey: false, bufferCommands: false });

schema.index({ ownerId: 1, messageHash: 1, createdAt: -1 });
schema.index({ ownerId: 1, createdAt: -1 });
schema.index({ ownerId: 1, "customer.id": 1, createdAt: -1 });
schema.index({ ownerId: 1, status: 1, businessDate: 1 });

export const Orders: Model<StoredOrder> = mongoose.models.Order || mongoose.model("Order", schema);

export function publicOrder(record: StoredOrder): Order {
  const { _id, ownerId, requestHash, messageHash, ...details } = record;
  void ownerId;
  void requestHash;
  void messageHash;
  return { id: _id, ...details };
}

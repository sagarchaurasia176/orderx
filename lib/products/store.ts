import "server-only";
import { randomUUID } from "node:crypto";
import mongoose, { Schema, type Model } from "mongoose";
import type { Owner } from "@/lib/auth";
import { connect } from "@/lib/db";
import type { Product, ProductDetails, Variant } from "./types";
import { ProductError } from "./validation";

type RecordData = Omit<Product, "id"> & { _id: string; ownerId: string };

const variant = new Schema<Variant>({
  id: { type: String, required: true },
  label: { type: String, required: true, maxlength: 60 },
  pricePaise: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  available: { type: Boolean, required: true },
}, { _id: false, id: false });

const schema = new Schema<RecordData>({
  _id: { type: String, default: () => randomUUID() },
  ownerId: { type: String, required: true, immutable: true },
  name: { type: String, required: true, maxlength: 100 },
  category: { type: String, required: true, maxlength: 60 },
  description: { type: String, default: "", maxlength: 600 },
  variants: { type: [variant], required: true },
  archived: { type: Boolean, default: false },
  version: { type: Number, default: 0 },
}, { timestamps: true, bufferCommands: false, versionKey: false });
schema.index({ ownerId: 1, name: 1 });

const Products: Model<RecordData> = mongoose.models.Product || mongoose.model("Product", schema);

function view({ _id, name, category, description, variants, archived, version }: RecordData): Product {
  return { id: _id, name, category, description, variants, archived, version };
}

export async function listProducts(owner: Owner) {
  await connect();
  return (await Products.find({ ownerId: owner.id }).sort({ name: 1 }).lean()).map(view);
}

export async function readProduct(owner: Owner, id: string) {
  await connect();
  const record = await Products.findOne({ _id: id, ownerId: owner.id }).lean();
  if (!record) throw new ProductError("Product not found.", 404);
  return view(record);
}

export async function createProduct(owner: Owner, details: ProductDetails) {
  await connect();
  const record = await Products.create({ ...details, ownerId: owner.id });
  return view(record.toObject());
}

export async function updateProduct(owner: Owner, product: Product, changes: Partial<ProductDetails> & { archived?: boolean }) {
  await connect();
  // Reject a stale edit if a second tab changed a price or availability.
  const record = await Products.findOneAndUpdate(
    { _id: product.id, ownerId: owner.id, version: product.version },
    { $set: changes, $inc: { version: 1 } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!record) throw new ProductError("This product has changed. Reload before editing.", 409);
  return view(record);
}

export async function readProductsById(owner: Owner, ids: string[]) {
  await connect();
  const records = await Products.find({ ownerId: owner.id, _id: { $in: ids } }).lean();
  return records.map(view);
}

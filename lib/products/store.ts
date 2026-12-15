import "server-only";
import { randomUUID } from "node:crypto";
import mongoose, { Schema, type Model } from "mongoose";
import type { Owner } from "@/lib/auth";
import { connect } from "@/lib/db";
import type { Product, ProductDetails, Variant } from "./types";
import { lastPage, parseList, searchPattern, type ListQuery } from "@/lib/records/page";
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
schema.index({ ownerId: 1, archived: 1, name: 1, _id: 1 });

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

function catalogueQuery(owner: Owner, { q, view }: ListQuery) {
  const pattern = searchPattern(q);
  return {
    ownerId: owner.id, archived: view === "archived",
    ...(q && { $or: [{ name: pattern }, { category: pattern }, { description: pattern }, { "variants.label": pattern }] }),
  };
}

function productRows(owner: Owner, query: ListQuery) {
  return Products.find(catalogueQuery(owner,query)).sort({ name: 1, _id: 1 }).lean();
}

export async function cataloguePage(owner: Owner, query = parseList(new URLSearchParams())) {
  await connect();
  const { size } = query;
  const [active, archived, categories, matches] = await Promise.all([
    Products.countDocuments({ ownerId: owner.id, archived: false }),
    Products.countDocuments({ ownerId: owner.id, archived: true }),
    Products.aggregate<{ _id: string }>([
      { $match: { ownerId: owner.id } }, { $group: { _id: "$category" } },
      { $sort: { _id: 1 } }, { $limit: 100 },
    ]),
    query.q ? Products.countDocuments(catalogueQuery(owner,query)) : null,
  ]);
  const total = matches ?? (query.view === "archived" ? archived : active);
  const page = Math.min(query.page,lastPage(total,size));
  const records = await productRows(owner,query).skip((page-1)*size).limit(size);
  return { page, size, total, rows: records.map(view), active, archived, categories: categories.map(c => c._id) };
}

export async function* exportProducts(owner: Owner, query: ListQuery) {
  await connect();
  const cursor = productRows(owner,query).cursor({ batchSize: 200 });
  try {
    for await (const record of cursor) yield view(record);
  } finally { await cursor.close(); }
}

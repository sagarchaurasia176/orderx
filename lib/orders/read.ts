import "server-only";
import type { Owner } from "@/lib/auth";
import { connect } from "@/lib/db";
import { Orders, publicOrder } from "./model";
import { stages, type OrderRow } from "./types";

export async function findOrder(owner: Owner, id: string) {
  await connect();
  const record = await Orders.findOne({ ownerId: owner.id, _id: id }).lean();
  return record ? publicOrder(record) : null;
}

export type Filters = { q?: string; status?: string; date?: string; page?: string };

export async function listOrders(owner: Owner, filters: Filters = {}, customerId?: string, limit = 20) {
  await connect();
  const q = filters.q?.trim().slice(0, 100) ?? "";
  const status = stages.find(s => s === filters.status);
  const date = filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date) ? filters.date : "";
  const match = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const where = {
    ownerId: owner.id,
    ...(customerId && { "customer.id": customerId }),
    ...(status && { status }),
    ...(date && { businessDate: date }),
    ...(q && { $or: [{ reference: match }, { "customer.name": match }, { "customer.phone": match }, { _id: q }] }),
  };
  const page = Math.max(1, Math.min(100000, Math.trunc(Number(filters.page)) || 1));
  const records = await Orders.find(where)
    .select("reference customer status createdAt businessDate currency totalPaise payments fulfillment")
    .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit + 1).lean();
  const rows: OrderRow[] = records.slice(0, limit).map(({ _id, ...rest }) => ({ ...rest, id: _id }));
  return { rows, page, hasNext: records.length > limit };
}

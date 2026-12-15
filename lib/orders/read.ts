import "server-only";
import type { Owner } from "@/lib/auth";
import { connect } from "@/lib/db";
import { Orders, publicOrder } from "./model";
import { parseList, lastPage, searchPattern } from "@/lib/records/page";
import { stages, type OrderRow } from "./types";

export async function findOrder(owner: Owner, id: string) {
  await connect();
  const record = await Orders.findOne({ ownerId: owner.id, _id: id }).lean();
  return record ? publicOrder(record) : null;
}

export type Filters = { q?: string; status?: string; date?: string; page?: string; size?: string };

function orderQuery(owner: Owner, filters: Filters, customerId?: string) {
  const q = filters.q?.trim().slice(0, 100) ?? "";
  const status = stages.find(s => s === filters.status);
  const date = filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date) ? filters.date : "";
  const match = searchPattern(q);
  return {
    ownerId: owner.id,
    ...(customerId && { "customer.id": customerId }),
    ...(status && { status }),
    ...(date && { businessDate: date }),
    ...(q && { $or: [{ reference: match }, { "customer.name": match }, { "customer.phone": match }, { _id: q }] }),
  };
}
function orderRows(owner: Owner, filters: Filters, customerId?: string) {
  return Orders.find(orderQuery(owner,filters,customerId))
    .select("reference customer status createdAt businessDate currency totalPaise payments fulfillment")
    .sort({ createdAt: -1, _id: -1 }).lean();
}

export async function listOrders(owner: Owner, filters: Filters = {}, customerId?: string, limit = 20) {
  await connect();
  const page = Math.max(1, Math.min(100000, Math.trunc(Number(filters.page)) || 1));
  const records = await orderRows(owner,filters,customerId).skip((page - 1) * limit).limit(limit + 1);
  const rows: OrderRow[] = records.slice(0, limit).map(({ _id, ...rest }) => ({ ...rest, id: _id }));
  return { rows, page, hasNext: records.length > limit };
}

export async function orderPage(owner: Owner, filters: Filters, customerId?: string) {
  await connect();
  const { page: requested, size } = parseList(new URLSearchParams(filters));
  const total = await Orders.countDocuments(orderQuery(owner,filters,customerId));
  const page = Math.min(requested,lastPage(total,size));
  const records = await orderRows(owner,filters,customerId).skip((page-1)*size).limit(size);
  const rows: OrderRow[] = records.map(({ _id,...rest }) => ({ ...rest,id:_id }));
  return { rows,total,page,size };
}

export async function* exportOrders(owner: Owner, filters: Filters, customerId?: string) {
  await connect();
  const cursor = orderRows(owner,filters,customerId).cursor({ batchSize: 200 });
  try {
    for await (const row of cursor) yield row;
  } finally { await cursor.close(); }
}

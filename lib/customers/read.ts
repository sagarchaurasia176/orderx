import "server-only";
import type { PipelineStage } from "mongoose";
import { lastPage, parseList, searchPattern, type ListQuery } from "@/lib/records/page";
import type { Owner } from "@/lib/auth";
import { connect } from "@/lib/db";
import { Orders } from "@/lib/orders/model";
import type { Customer, CustomerSummary } from "@/lib/orders/types";

export async function findCustomer(owner: Owner, id: string): Promise<Customer | null> {
  await connect();
  const order = await Orders.findOne({ ownerId: owner.id, "customer.id": id }).select("customer").lean();
  return order?.customer ?? null;
}

function directory(owner: Owner, id?: string, query?: ListQuery): PipelineStage[] {
  const pattern = query?.q ? searchPattern(query.q) : null;
  const cancelled = { $eq: ["$status","Cancelled"] };
  const paid = { $sum: "$payments.amountPaise" };
  const pipeline: PipelineStage[] = [
    { $match: { ownerId: owner.id, ...(id ? { "customer.id": id } : {}),
      ...(pattern && { $or: [{ "customer.name": pattern },{ "customer.phone": pattern },{ "customer.id": pattern }] }),
    } },
    { $group: {
      _id: { customer: "$customer.id", currency: "$currency" },
      contact: { $first: "$customer" }, count: { $sum: 1 },
      sales: { $sum: { $cond: [cancelled,0,"$totalPaise"] } },
      paid: { $sum: { $cond: [cancelled,0,paid] } },
      reconciliation: { $sum: { $cond: [cancelled,paid,0] } },
      due: { $sum: { $cond: [
        { $eq: ["$status", "Cancelled"] }, 0,
        { $subtract: ["$totalPaise", { $sum: "$payments.amountPaise" }] },
      ] } },
    } },
    { $sort: { "_id.currency": 1 } },
    { $group: {
      _id: "$_id.customer", name: { $first: "$contact.name" }, phone: { $first: "$contact.phone" },
      count: { $sum: "$count" }, balances: { $push: { currency: "$_id.currency", count: "$count", due: "$due", sales: "$sales", paid: "$paid", reconciliation: "$reconciliation" } },
    } },
    { $project: { _id: 0, id: "$_id", name: 1, phone: 1, count: 1, balances: 1 } },
  ];
  if (query?.view === "due") pipeline.push({ $match: { "balances.due": { $gt: 0 } } });
  if (query?.view === "clear") pipeline.push({ $match: { "balances.due": { $not: { $gt: 0 } } } });
  pipeline.push({ $sort: { name: 1, id: 1 } });
  return pipeline;
}

export async function customers(owner: Owner, id?: string): Promise<CustomerSummary[]> {
  await connect();
  return Orders.aggregate<CustomerSummary>(directory(owner,id));
}

export async function customerPage(owner: Owner, query = parseList(new URLSearchParams())) {
  await connect();
  const { size } = query;
  const pipeline = directory(owner,undefined,query);
  const [result] = await Orders.aggregate<{ rows: CustomerSummary[]; counts: { total: number }[] }>([
    ...pipeline, { $facet: {
      rows: [{ $skip: (query.page-1)*size },{ $limit: size }],
      counts: [{ $count: "total" }],
    } },
  ]);
  const total = result.counts[0]?.total ?? 0;
  const page = Math.min(query.page,lastPage(total,size));
  const rows = query.page === page || !total ? result.rows :
    await Orders.aggregate<CustomerSummary>([...pipeline,{ $skip: (page-1)*size },{ $limit: size }]);
  return { page, size, rows, total };
}

export async function* exportCustomers(owner: Owner, query: ListQuery) {
  await connect();
  const cursor = Orders.aggregate<CustomerSummary>(directory(owner,undefined,query)).cursor({ batchSize: 200 });
  try {
    for await (const row of cursor) yield row;
  } finally { await cursor.close(); }
}

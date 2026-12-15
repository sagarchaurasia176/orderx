import "server-only";
import type { Owner } from "@/lib/auth";
import { connect } from "@/lib/db";
import { Orders } from "@/lib/orders/model";
import type { Customer, CustomerSummary } from "@/lib/orders/types";

export async function findCustomer(owner: Owner, id: string): Promise<Customer | null> {
  await connect();
  const order = await Orders.findOne({ ownerId: owner.id, "customer.id": id }).select("customer").lean();
  return order?.customer ?? null;
}

export async function customers(owner: Owner, id?: string): Promise<CustomerSummary[]> {
  await connect();
  return Orders.aggregate<CustomerSummary>([
    { $match: { ownerId: owner.id, ...(id ? { "customer.id": id } : {}) } },
    { $group: {
      _id: { customer: "$customer.id", currency: "$currency" },
      contact: { $first: "$customer" }, count: { $sum: 1 },
      due: { $sum: { $cond: [
        { $eq: ["$status", "Cancelled"] }, 0,
        { $subtract: ["$totalPaise", { $sum: "$payments.amountPaise" }] },
      ] } },
    } },
    { $group: {
      _id: "$_id.customer", name: { $first: "$contact.name" }, phone: { $first: "$contact.phone" },
      count: { $sum: "$count" }, balances: { $push: { currency: "$_id.currency", due: "$due" } },
    } },
    { $project: { _id: 0, id: "$_id", name: 1, phone: 1, count: 1, balances: 1 } },
    { $sort: { name: 1, id: 1 } },
  ]);
}

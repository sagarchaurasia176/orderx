import "server-only";
import type { Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { connect } from "@/lib/db";
import { Orders } from "@/lib/orders/model";
import { bounds, buckets, type Period } from "./period";
import type { Report, Totals } from "./types";

type Result = Omit<Report,"customers"> & { customers: { count: number }[] };

export async function readReport(owner: Owner, business: Details, today: string, period: Period = "all", chart = false): Promise<Report> {
  await connect();
  const { start, end } = bounds(today, period);
  const chartStart = chart ? buckets(today, "Monthly")[0].start : "9999-12-31";
  const range = { $gte: start, $lte: end };
  const date = (field: string) => ({ $dateToString: {
    format: "%Y-%m-%d", date: { $toDate: field }, timezone: business.timeZone,
  } });
  const valid = { status: { $ne: "Cancelled" }, day: range };
  const timed = { $and: [{ $ne: ["$status","Cancelled"] }, { $gte: ["$day",start] }, { $lte: ["$day",end] }] };
  const paid = (cancelled: boolean) => ({ $sum: { $cond: [
    { $eq: [{ $eq: ["$status","Cancelled"] },cancelled] }, "$received", 0,
  ] } });
  // Compute payment dates independently. A receipt today may belong to an older order.
  const [data] = await Orders.aggregate<Result>([
    { $match: { ownerId: owner.id } },
    { $project: {
      day: date("$createdAt"), createdAt: 1, status: 1, totalPaise: 1, currency: 1,
      "items.productId": 1, "items.name": 1, "items.quantity": 1, "customer.id": 1, "customer.name": 1,
      dueDate: 1, dueTime: 1, fulfillment: 1, reference: 1,
      due: { $subtract: ["$totalPaise", { $sum: "$payments.amountPaise" }] },
      received: { $sum: { $map: { input: "$payments", as: "p", in: {
        $let: { vars: { day: date("$$p.recordedAt") }, in: { $cond: [
          { $and: [{ $gte: ["$$day",start] },{ $lte: ["$$day",end] }] }, "$$p.amountPaise", 0,
        ] } },
      } } } },
    } },
    { $facet: {
      totals: [
        { $group: {
          _id: "$currency",
          orders: { $sum: { $cond: [timed,1,0] } },
          sales: { $sum: { $cond: [timed,"$totalPaise",0] } },
          collected: paid(false), reconciliation: paid(true),
          // Snapshot balances and the open queue include all confirmation dates.
          outstanding: { $sum: { $cond: [{ $eq: ["$status","Cancelled"] },0,"$due"] } },
          open: { $sum: { $cond: [{ $in: ["$status",["Completed","Cancelled"]] },0,1] } },
        } },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, currency: "$_id", orders: 1, sales: 1, collected: 1, reconciliation: 1, outstanding: 1, open: 1 } },
      ],
      daily: [
        { $match: { status: { $ne: "Cancelled" }, day: { $gte: chartStart } } },
        { $group: { _id: { day: "$day", currency: "$currency" }, sales: { $sum: "$totalPaise" } } },
        { $project: { _id: 0, day: "$_id.day", currency: "$_id.currency", sales: 1 } },
      ],
      customers: [{ $group: { _id: "$customer.id" } },{ $count: "count" }],
      repeat: [
        { $match: valid },
        { $group: { _id: "$customer.id", name: { $first: "$customer.name" }, orders: { $sum: 1 } } },
        { $match: { orders: { $gt: 1 } } }, { $sort: { orders: -1, name: 1, _id: 1 } }, { $limit: 5 },
        { $project: { _id: 0, id: "$_id", name: 1, orders: 1 } },
      ],
      sellers: [
        { $match: valid }, { $unwind: "$items" },
        { $group: { _id: "$items.productId", units: { $sum: "$items.quantity" },
          name: { $top: { sortBy: { createdAt: -1, _id: -1 }, output: "$items.name" } } } },
        { $sort: { units: -1, name: 1, _id: 1 } }, { $limit: 5 },
        { $project: { _id: 0, id: "$_id", name: 1, units: 1 } },
      ],
      deliveries: [
        { $match: { fulfillment: "Delivery", status: { $nin: ["Completed","Cancelled"] },
          dueDate: { $gte: start > today ? start : today, $lte: end } } },
        { $set: { sequence: { $cond: [{ $eq: ["$dueTime",""] },"24:00","$dueTime"] } } },
        { $sort: { dueDate: 1, sequence: 1, _id: 1 } }, { $limit: 5 },
        { $project: { _id: 0, id: "$_id", name: "$customer.name", date: "$dueDate", time: "$dueTime", reference: 1 } },
      ],
    } },
  ]);
  const zero: Totals = { currency: business.currency, sales: 0, orders: 0, open: 0, collected: 0, outstanding: 0, reconciliation: 0 };
  return { ...data, totals: data.totals.length ? data.totals : [zero], customers: data.customers[0]?.count ?? 0 };
}

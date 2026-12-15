import "server-only";
import type { Owner } from "@/lib/auth";
import { balance } from "./balance";
import { fields, OrderError, positive } from "./errors";
import { Orders, publicOrder } from "./model";
import { findOrder } from "./read";
import { stages, type Order } from "./types";

function transition(order: Order, status: unknown) {
  if (order.status === "Completed" || order.status === "Cancelled" ||
      (status !== "Cancelled" && status !== stages[stages.indexOf(order.status) + 1])) {
    throw new OrderError("This status change is not allowed.");
  }
  return { $set: { status } };
}

function payment(order: Order, amount: unknown) {
  if (order.status === "Cancelled") throw new OrderError("Cancelled orders cannot receive payments.");
  const amountPaise = positive(amount, "Enter a positive payment amount.");
  if (amountPaise > balance(order).due) throw new OrderError("Payment exceeds the remaining balance.");
  return { $push: { payments: { amountPaise, recordedAt: new Date().toISOString() } } };
}

export async function changeOrder(owner: Owner, id: string, input: unknown) {
  const data = fields(input, ["version", "status", "amountPaise"]);
  const order = await findOrder(owner, id);
  if (!order) throw new OrderError("Order not found.", 404);
  if (data.version !== order.version) throw new OrderError("Order changed. Refresh before continuing.", 409);
  if (("status" in data) === ("amountPaise" in data)) throw new OrderError("Submit one change at a time.");
  const update = "status" in data ? transition(order, data.status) : payment(order, data.amountPaise);
  // Optimistic concurrency protects against simultaneous payments, status changes and retries.
  const record = await Orders.findOneAndUpdate(
    { ownerId: owner.id, _id: id, version: order.version },
    { ...update, $inc: { version: 1 } }, { returnDocument: "after", runValidators: true },
  ).lean();
  if (!record) throw new OrderError("Order changed. Refresh before continuing.", 409);
  return publicOrder(record);
}

import type { OrderRow } from "./types";

export function balance(order: Pick<OrderRow, "payments" | "status" | "totalPaise">) {
  const paid = order.payments.reduce((sum, entry) => sum + entry.amountPaise, 0);
  const cancelled = order.status === "Cancelled";
  return {
    paid,
    due: cancelled ? 0 : order.totalPaise - paid,
    label: cancelled ? (paid ? "Reconciliation needed" : "Cancelled") :
      paid === 0 ? "Unpaid" : paid === order.totalPaise ? "Paid" : "Partially paid",
    reconcile: cancelled && paid > 0,
  };
}

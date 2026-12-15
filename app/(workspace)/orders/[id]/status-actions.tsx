import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { stages } from "@/lib/orders/types";
import type { ActionProps } from "./order-detail";

export function StatusActions({ order, pending, change }: ActionProps) {
  const done = order.status === "Cancelled" || order.status === "Completed";
  const next = stages[stages.indexOf(order.status) + 1];
  const prompt = order.payments.length
    ? "Cancel this order? Payments will stay in its history and need manual reconciliation. No refund will be sent."
    : "Cancel this order? The order will remain in your history.";
  return (
    <section className="panel sales-card order-status">
      <div className="sales-heading">
        <h2>Order status</h2>
        <span role="status" className="stage" data-stage={order.status}>{order.status}</span>
      </div>
      {!done && <>
        <div className="sales-heading">
          <button className="danger-link" disabled={pending}
            onClick={() => { if (window.confirm(prompt)) change({ status: "Cancelled" }); }}>Cancel order</button>
          <button className="cta" disabled={pending} onClick={() => change({ status: next })}>
            Mark {next}<ArrowRight size={16}/>
          </button>
        </div>
        <small>To change confirmed items, cancel this order and create a new one.</small>
      </>}
      {order.status === "Cancelled" && <Link prefetch={false} className="text-link" href="/orders/new">Create a new order →</Link>}
    </section>
  );
}

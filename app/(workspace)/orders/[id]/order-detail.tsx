"use client";

import Link from "next/link";
import { useState } from "react";
import { timestamp } from "@/lib/orders/format";
import type { Order } from "@/lib/orders/types";
import { orderRequest, RequestError } from "../request";
import { Receipt } from "../receipt";
import { StatusActions } from "./status-actions";
import { Payments } from "./payments";

export type ActionProps = {
  order: Order;
  pending: boolean;
  change: (data: { status: string } | { amountPaise: number }) => Promise<void>;
};

export function OrderDetail({ initial }: { initial: Order }) {
  const [order, setOrder] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const change: ActionProps["change"] = async data => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      setOrder(await orderRequest<Order>("/" + order.id, { ...data, version: order.version }, "PATCH"));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Connection lost. Refresh to check the latest order.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="overview sales">
      <Link prefetch={false} className="text-link" href="/orders">← Orders</Link>
      <div className="sales-heading detail-title">
        <div><h1>{order.reference}</h1><p>{timestamp(order.createdAt, order.timeZone)} · {order.timeZone}</p></div>
        <a className="secondary" href={"/customers/" + order.customer.id}>Customer history →</a>
      </div>
      {error && <p role="alert" className="warning">{error} <a className="text-link" href={"/orders/" + order.id}>Refresh</a></p>}
      <div className="detail-grid">
        <div>
          <Receipt quote={order}/>
          <StatusActions order={order} pending={pending} change={change}/>
        </div>
        <Payments key={order.version} order={order} pending={pending} change={change}/>
      </div>
    </main>
  );
}

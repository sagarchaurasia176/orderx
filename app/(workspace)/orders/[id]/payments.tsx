import { useState, type FormEvent } from "react";
import { balance } from "@/lib/orders/balance";
import { money, timestamp } from "@/lib/orders/format";
import { toPaise } from "@/lib/products/types";
import type { ActionProps } from "./order-detail";

export function Payments({ order, pending, change }: ActionProps) {
  const { paid, due, label, reconcile } = balance(order);
  const [warning, setWarning] = useState("");
  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountPaise = toPaise(String(new FormData(event.currentTarget).get("amount")));
    if (!amountPaise || amountPaise > due) return setWarning("Enter a positive amount within the balance due.");
    setWarning("");
    change({ amountPaise });
  }
  return (
    <section className="panel sales-card payments">
      <div className="sales-heading"><h2>Payments</h2><span className="stage" data-stage={label}>{label}</span></div>
      <div className="amounts">
        <div><small>Received</small><strong>{money(paid, order.currency)}</strong></div>
        <div><small>Balance due</small><strong>{money(due, order.currency)}</strong></div>
      </div>
      {reconcile && <p className="warning" role="alert">This cancelled order has recorded payments. Reconcile them manually. No refund was sent.</p>}
      {due > 0 && <form onSubmit={record}>
        <div className="fields">
          <label className="wide">Amount received ({order.currency})
            <input required name="amount" inputMode="decimal" placeholder="0.00" disabled={pending}/>
          </label>
        </div>
        <label className="verified-check">
          <input type="checkbox" required disabled={pending}/> I verified this payment.
        </label>
        {warning && <p className="warning" role="alert">{warning}</p>}
        <button className="cta" disabled={pending}>Record payment</button>
        <small>Records a payment you already received. No money moves through OrderX.</small>
      </form>}
      {!!order.payments.length && <>
        <h3>Payment history</h3>
        <ul>
          {order.payments.map((entry, i) => (
            <li key={i}>
              <strong>{money(entry.amountPaise, order.currency)}</strong>
              <small>{timestamp(entry.recordedAt, order.timeZone)} · {order.timeZone}</small>
            </li>
          ))}
        </ul>
      </>}
    </section>
  );
}

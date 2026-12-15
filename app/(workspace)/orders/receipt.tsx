import { calendarDate, money } from "@/lib/orders/format";
import type { Quote } from "@/lib/orders/types";

export function Receipt({ quote }: { quote: Quote }) {
  return (
    <section className="panel sales-card receipt-card">
      <h2>Order details</h2>
      <ul>
        {quote.items.map(item => (
          <li key={item.variantId}>
            <div>
              <strong>{item.name}</strong>
              <small>{item.variant} · {item.quantity} × {money(item.unitPaise, quote.currency)}</small>
            </div>
            <strong>{money(item.linePaise, quote.currency)}</strong>
          </li>
        ))}
      </ul>
      <div className="sales-heading grand-total"><strong>Order total</strong><strong>{money(quote.totalPaise, quote.currency)}</strong></div>
      <dl className="fulfillment">
        <dt>Customer</dt><dd>{quote.customer.name}{quote.customer.phone && " · " + quote.customer.phone}</dd>
        <dt>Fulfilment</dt><dd>{quote.fulfillment}{quote.address && " · " + quote.address}</dd>
        {quote.dueDate && <><dt>Due</dt><dd>{calendarDate(quote.dueDate)} {quote.dueTime} · {quote.timeZone}</dd></>}
        {quote.notes && <><dt>Notes</dt><dd>{quote.notes}</dd></>}
      </dl>
    </section>
  );
}

import { ChevronRight } from "lucide-react";
import type { OrderRow } from "@/lib/orders/types";
import { balance } from "@/lib/orders/balance";
import { money, calendarDate } from "@/lib/orders/format";

export function OrderRows({ rows }: { rows: OrderRow[] }) {
  return (
    <ul className="order-rows">
      {rows.map(row => {
        const amounts = balance(row);
        return (
          <li key={row.id}>
            <a href={"/orders/" + row.id}>
              <div>
                <strong>{row.customer.name}</strong>
                <small>{row.reference} · {calendarDate(row.businessDate)}</small>
              </div>
              <div>
                <span className="stage" data-stage={row.status}>{row.status}</span>
                <small>{row.fulfillment}</small>
              </div>
              <div>
                <strong>{money(row.totalPaise, row.currency)}</strong>
                <small className={amounts.reconcile ? "attention" : ""}>
                  {amounts.due ? money(amounts.due, row.currency) + " due" : amounts.label}
                </small>
              </div>
              <ChevronRight size={18}/>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

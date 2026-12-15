import { listOrders, type Filters } from "@/lib/orders/read";
import type { Owner } from "@/lib/auth";
import { OrderRows } from "./order-rows";

export async function OrderList({ owner, filters, customerId }: { owner: Owner; filters: Filters; customerId?: string }) {
  const { rows, page, hasNext } = await listOrders(owner, filters, customerId);
  const link = (number: number) => "?" + new URLSearchParams({ ...filters, page: String(number) });
  return (
    <section className="panel list-panel">
      {rows.length ? <OrderRows rows={rows}/> :
        <div className="empty-orders">
          <h2>{filters.q || filters.status || filters.date || page > 1 ? "No matching orders" : "No orders yet"}</h2>
          <p>{filters.q || filters.status || filters.date ? "Change the filters or clear your search." : "Confirmed orders will appear here."}</p>
        </div>}
      {(page > 1 || hasNext) && <div className="sales-actions pagination">
        {page > 1 && <a className="text-link" href={link(page-1)}>← Previous</a>}
        Page {page}
        {hasNext && <a className="text-link" href={link(page+1)}>Next →</a>}
      </div>}
    </section>
  );
}

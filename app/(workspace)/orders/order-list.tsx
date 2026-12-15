import { orderPage, type Filters } from "@/lib/orders/read";
import { balance } from "@/lib/orders/balance";
import { calendarDate, money } from "@/lib/orders/format";
import type { Owner } from "@/lib/auth";
import { Grid } from "../records/grid";
import { DownloadExcel, Pager } from "../records/controls";

export async function OrderList({ owner, filters, customerId }: { owner: Owner; filters: Filters; customerId?: string }) {
  const { rows,page,size,total } = await orderPage(owner,filters,customerId);
  const excelFilters = { q: filters.q || "", status: filters.status || "", date: filters.date || "", customer: customerId || "" };
  const filtered = filters.q || filters.status || filters.date;
  return (
    <section className="panel list-panel record-panel">
      <div className="directory-tools">
        <strong>{total.toLocaleString("en-IN")} {total === 1 ? "order" : "orders"}</strong>
        <DownloadExcel kind="orders" filters={excelFilters} total={total}/>
      </div>
      {rows.length ? <>
        <Grid label="Orders" columns={["Customer","Outstanding","Status","Order date","Total","Collected","Payment","Method","Currency"]}>
          {rows.map(row => {
            const amounts = balance(row);
            const price = (value: number) => money(value,row.currency);
            return <tr key={row.id}>
              <th scope="row" className="identity-cell">
                <a href={"/orders/" + row.id}>{row.customer.name}<small>{row.reference}</small></a>
              </th>
              <td className="numeric"><strong className={amounts.due ? "record-due" : "record-clear"}>{price(amounts.due)}</strong></td>
              <td><span className="stage" data-stage={row.status}>{row.status}</span></td>
              <td>{calendarDate(row.businessDate)}</td>
              <td className="numeric">{price(row.totalPaise)}</td>
              <td className="numeric">{price(amounts.reconcile ? 0 : amounts.paid)}</td>
              <td>{amounts.label}{amounts.reconcile && <small>{price(amounts.paid)} received</small>}</td>
              <td>{row.fulfillment}</td>
              <td>{row.currency}</td>
            </tr>;
          })}
        </Grid>
        <Pager total={total} page={page} size={size} unit="orders"/>
      </> : <div className="empty-orders">
        <h2>{filtered ? "No matching orders" : "No orders yet"}</h2>
        <p>{filtered ? "Change the filters or clear your search." : "Confirmed orders will appear here."}</p>
      </div>}
    </section>
  );
}

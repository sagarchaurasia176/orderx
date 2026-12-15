"use client";

import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import type { CustomerSummary } from "@/lib/orders/types";
import { money } from "@/lib/orders/format";
import type { RecordPage } from "@/lib/records/page";
import { DownloadExcel, Pager, RecordSearch } from "../records/controls";
import { Grid } from "../records/grid";
import { useRecords } from "../records/use-records";

const views = [["","All customers"],["due","Payment pending"],["clear","No balance"]];
const columns = ["Customer","Outstanding","Phone","Orders","Sales","Collected","Cancelled receipts","Currency"];

export function CustomerList({ initial,initialView }: { initial: RecordPage<CustomerSummary>; initialView: string }) {
  const { data,query,loading,error,load,search,filter,paginate } = useRecords("customers",initial,initialView);
  const { rows,total,page,size } = data;
  const filtered = query.q.trim() || query.view;
  return (
    <>
      <div className="sales-heading directory-heading">
        <div><h1>Customers</h1><p>Track payments and open a customer’s order history.</p></div>
        <div className="sales-actions">
          <DownloadExcel kind="customers" total={total} disabled={loading || !!error} filters={{ q:query.q,view:query.view }}/>
          <Link prefetch={false} className="cta" href="/orders/new"><Plus size={18}/> New order</Link>
        </div>
      </div>
      <section className="panel record-panel" aria-label="Customer directory" aria-busy={loading}>
        <div className="directory-tools">
          <div className="balance-views" role="group" aria-label="Payment filter">
            {views.map(([value,label]) => <button key={value} type="button" aria-pressed={value === query.view}
              onClick={() => filter(value)}>{label}</button>)}
          </div>
          <RecordSearch label="Find customers" placeholder="Search name, phone or ID" value={query.q} change={search}/>
        </div>
        {error ? <p role="alert" className="warning">{error} <button onClick={() => load({})}>Retry</button></p> :
          rows.length ? <>
            <Grid label="Customer balances" columns={columns} reset={[page,size,query.view].join("-")}>
              {rows.map(c => c.balances.map((b,i) => (
                <tr key={c.id + b.currency}>
                  {!i && <th scope="rowgroup" rowSpan={c.balances.length} className="identity-cell">
                    <a href={"/customers/" + c.id}>{c.name}<ArrowUpRight size={15}/></a>
                    <small>#{c.id.slice(0,8)}</small>
                  </th>}
                  <td className="numeric"><strong className={b.due ? "record-due" : "record-clear"}>{money(b.due,b.currency)}</strong></td>
                  {!i && <td rowSpan={c.balances.length}>{c.phone || "No phone"}</td>}
                  <td className="numeric">{b.count}</td>
                  <td className="numeric">{money(b.sales,b.currency)}</td>
                  <td className="numeric">{money(b.paid,b.currency)}</td>
                  <td className="numeric">{b.reconciliation ? money(b.reconciliation,b.currency) : "—"}</td>
                  <td>{b.currency}</td>
                </tr>
              )))}
            </Grid>
            <Pager total={total} page={page} size={size} change={paginate} disabled={loading} unit="customers"/>
          </> : <div className="empty-orders">
            <h2>{filtered ? "No matching customers" : "No customers yet"}</h2>
            {filtered ? <button className="text-link" onClick={() => load({ page:1, q:"",view:"" })}>Clear filters</button> :
              <p>Confirm an order to add a customer and start their history.</p>}
          </div>}
      </section>
    </>
  );
}

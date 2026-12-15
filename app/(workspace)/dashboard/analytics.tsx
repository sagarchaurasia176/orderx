import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChartNoAxesCombined, CircleDollarSign, Clock3, PackageOpen, ReceiptText, Users } from "lucide-react";
import { calendarDate, money } from "@/lib/orders/format";
import type { Report } from "@/lib/reports/types";
import { SalesChart } from "./sales-chart";

type Props = { report: Report; today: string; timeZone: string; currency: string };

export function Analytics({ report, today, timeZone, currency }: Props) {
  const { totals, deliveries, sellers, repeat } = report;
  const amounts = (field: "sales" | "collected" | "outstanding" | "reconciliation") =>
    totals.map(t => <span key={t.currency}>{money(t[field],t.currency)}{totals.length > 1 ? " " + t.currency : ""}</span>);
  const cards = [
    { label: "Sales", value: amounts("sales"), Icon: ChartNoAxesCombined },
    { label: "Collected", value: amounts("collected"), Icon: CircleDollarSign },
    { label: "Outstanding", value: amounts("outstanding"), Icon: Clock3 },
    { label: "Orders", value: totals.reduce((n,t) => n + t.orders,0), Icon: ReceiptText },
    { label: "Open orders", value: totals.reduce((n,t) => n + t.open,0), Icon: PackageOpen },
    { label: "Customers", value: report.customers, Icon: Users },
  ];
  const currencies = totals.map(t => t.currency);
  return (
    <section aria-label="Analytics" className="analytics">
      <div className="sales-heading report-heading">
        <h2>Business overview</h2>
        <p>All time · {calendarDate(today)} · {timeZone}</p>
      </div>
      <dl className="report-cards panel">
        {cards.map(({ label, value, Icon }) => <div key={label}>
          <dt><Icon size={16}/>{label === "Customers" || label === "Outstanding" || label === "Orders" ?
            <Link prefetch={false} aria-label={"View " + label.toLowerCase() + " records"}
              href={label === "Orders" ? "/orders" : label === "Outstanding" ? "/customers?view=due" : "/customers"}>{label}<ArrowUpRight size={13}/></Link> : label}</dt>
          <dd>{value}</dd>
        </div>)}
      </dl>
      {totals.some(t => t.reconciliation > 0) && <p className="notice">
        <strong>Reconciliation needed</strong> · {amounts("reconciliation")} received on cancelled orders. Excluded from collections.
        {" "}<Link prefetch={false} className="text-link" href="/orders?status=Cancelled">Review cancellations →</Link>
      </p>}
      <div className="reports-primary">
        <SalesChart today={today} daily={report.daily} currencies={currencies} initial={currencies.includes(currency) ? currency : currencies[0]}/>
        <section className="panel scheduled">
          <h3><CalendarDays size={18}/> Upcoming deliveries</h3>
          <p>Next five scheduled orders</p>
          {deliveries.length ? <ul>
            {deliveries.map(d => <li key={d.id}><a href={"/orders/" + d.id}>
              <strong>{d.name}</strong><ArrowUpRight size={16}/>
              <small>{d.date === today ? "Today" : calendarDate(d.date)} · {d.time || "Time not set"} · {d.reference}</small>
            </a></li>)}
          </ul> : <p className="report-empty">No deliveries scheduled from today onward.</p>}
        </section>
      </div>
      <div className="report-ranks">
        <section className="panel">
          <h3>Best sellers</h3><p>Units sold across all variants</p>
          {sellers.length ? <ol>
            {sellers.map((s,i) => <li key={s.id}>
              <span className="rank">{i+1}</span><strong>{s.name}</strong>
              <span>{s.units} {s.units === 1 ? "unit" : "units"}</span>
            </li>)}
          </ol> : <p className="report-empty">Your first sale will start this list.</p>}
        </section>
        <section className="panel">
          <h3>Repeat customers</h3><p>Two or more non-cancelled orders</p>
          {repeat.length ? <ol>
            {repeat.map(c => <li key={c.id}>
              <a href={"/customers/" + c.id}>{c.name}<ArrowUpRight size={15}/></a>
              <span>{c.orders} orders</span>
            </li>)}
          </ol> : <p className="report-empty">No repeat customers yet.</p>}
        </section>
      </div>
      <details className="report-notes">
        <summary>How these figures are calculated</summary>
        <p>Sales and order count use confirmation dates and exclude cancelled orders. Collections use verified payment dates. Open orders exclude completed and cancelled orders. Outstanding includes unpaid balances on completed orders. Customers include everyone on record. Weeks start on Monday in {timeZone}.</p>
      </details>
    </section>
  );
}

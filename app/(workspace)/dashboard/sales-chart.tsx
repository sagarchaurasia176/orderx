"use client";

import { useState } from "react";
import { calendarDate, money } from "@/lib/orders/format";
import { buckets, type Interval } from "@/lib/reports/period";
import type { DailySale } from "@/lib/reports/types";

type Props = { daily: DailySale[]; today: string; currencies: string[]; initial: string };
const intervals: Interval[] = ["Daily","Weekly","Monthly"];

export function SalesChart({ daily, today, currencies, initial }: Props) {
  const [interval,setInterval] = useState<Interval>("Daily");
  const [currency,setCurrency] = useState(initial);
  const [selected,select] = useState<string>("");
  const series = buckets(today,interval).map(bucket => {
    const sales = daily.filter(d => d.currency === currency && d.day >= bucket.start && d.day <= bucket.end)
      .reduce((sum,d) => sum + d.sales,0);
    const label = calendarDate(bucket.start) + (bucket.start === bucket.end ? "" : " – " + calendarDate(bucket.end));
    return { ...bucket, sales, description: label + " · " + money(sales,currency) };
  });
  const max = Math.max(...series.map(b => b.sales));
  const active = series.find(b => b.start === selected) ?? series[series.length - 1];
  const range = calendarDate(series[0].start) + " – " + calendarDate(today);
  return (
    <section className="panel sales-chart" aria-label="Sales chart">
      <div className="sales-heading">
        <h3>Sales trend</h3>
        <div className="mode-switch" role="group" aria-label="Group sales by">
          {intervals.map(i => <button key={i} type="button" aria-pressed={interval === i} onClick={() => {
            setInterval(i);
            select("");
          }}>{i}</button>)}
        </div>
      </div>
      <div className="sales-heading">
        <div><strong>{money(series.reduce((sum,b) => sum+b.sales,0),currency)}</strong>
          <p>{range}</p></div>
        {currencies.length > 1 && <select value={currency} aria-label="Sales currency" onChange={e => setCurrency(e.target.value)}>
          {currencies.map(c => <option key={c}>{c}</option>)}
        </select>}
      </div>
      {max ? <>
        <div className="chart-bars">
          {series.map(b => <button key={b.start} type="button" aria-label={b.description} aria-pressed={b.start === active.start}
            onFocus={() => select(b.start)} onMouseEnter={() => select(b.start)} onClick={() => select(b.start)}>
            <span className="bar-track"><span style={{height: (b.sales / max * 100) + "%"}}/></span>
            {b.label}
          </button>)}
        </div>
        <p className="chart-value" aria-live="polite">{active.description}</p>
      </> : <p className="report-empty">No sales in this period. Try a different view or confirm an order.</p>}
    </section>
  );
}

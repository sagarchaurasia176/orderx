import type { Suggestion } from "@/lib/ai/types";
import { money } from "@/lib/orders/format";
import type { Quote } from "@/lib/orders/types";

export function Advance({ suggestion, currency, checked, setChecked }: {
  suggestion: Suggestion; currency: string; checked: boolean; setChecked: (value: boolean) => void;
}) {
  const { advance, payment } = suggestion;
  return (
    <section className="panel sales-card">
      <h2>Reported payment</h2>
      <p>“{payment}”</p>
      {advance ? <>
        <label className="verified-check">
          <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)}/>
          I verified receipt of {money(advance, currency)} in my payment records.
        </label>
        <p>{checked ? "This payment will be recorded when you confirm." : "The full amount is due until you verify payment."}</p>
      </> : <p>Check your payment records and enter the amount after confirmation.</p>}
    </section>
  );
}

export function BalanceSummary({ quote }: { quote: Quote }) {
  const paid = quote.verifiedAdvancePaise ?? 0;
  return <div className="amounts">
    <div><small>Verified advance</small><strong>{money(paid, quote.currency)}</strong></div>
    <div><small>Balance due</small><strong>{money(quote.totalPaise - paid, quote.currency)}</strong></div>
  </div>;
}

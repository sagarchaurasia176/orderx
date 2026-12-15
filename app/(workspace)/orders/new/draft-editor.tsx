"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, ArrowRight } from "lucide-react";
import type { Customer, Draft, Order, Review } from "@/lib/orders/types";
import { orderRequest, RequestError } from "../request";
import { Receipt } from "../receipt";
import { CustomerFields } from "./customer-fields";
import { ItemFields, type Option } from "./item-fields";
import { FulfillmentFields } from "./fulfillment-fields";
import type { Prepared } from "@/lib/ai/types";
import { Advance, BalanceSummary } from "./advance";
import { money } from "@/lib/orders/format";
import { useMessageReview } from "./use-message-review";
import { readForm } from "./read-form";

type Props = { contacts: Customer[]; selected: string; currency: string; timeZone: string; options: Option[];
  prepared?: Prepared; onDiscard?: () => void };

export function DraftEditor({ contacts, selected, currency, timeZone, options, prepared, onDiscard }: Props) {
  const [manual, setReview] = useState<(Review & { draft: Draft }) | null>(null);
  const [pending, setPending] = useState(false);
  const suggestion = prepared?.suggestion;
  const [verified, setVerified] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [error, setError] = useState("");

  const form = useRef<HTMLFormElement>(null);
  const auto = useMessageReview(form, prepared, verified);
  const review = prepared ? auto.review : manual;

  function edited() {
    if (!prepared) return;
    auto.invalidate();
    setError("");
  }

  async function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || prepared) return;
    const draft = readForm(e.currentTarget, options);
    setPending(true);
    setError("");
    try {
      const result = await orderRequest<Review>("/preview", draft);
      setReview({ ...result, draft });
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Couldn’t load the preview. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function confirm() {
    if (pending || !review || (prepared?.duplicate && !repeat)) return;
    if (prepared && JSON.stringify(auto.snapshot()) !== JSON.stringify(review.draft)) {
      edited();
      return;
    }
    setPending(true);
    setError("");
    const { key, signature, draft } = review;
    try {
      const order = await orderRequest<Order>("", { key, signature, draft });
      window.location.replace("/orders/" + order.id);
    } catch (err) {
      if (err instanceof RequestError && err.status === 409) {
        if (prepared) auto.invalidate();
        else setReview(null);
      }
      setError(err instanceof RequestError ? err.message : "Connection interrupted. Retry confirmation to check this order.");
      setPending(false);
    }
  }

  return (
    <>
      {prepared ? <h2>Review your draft</h2> : <h1>{review ? "Review order" : "New order"}</h1>}
      <p>{review ? "Check the customer and catalogue prices before confirming." : "Nothing is saved until you confirm the order."}</p>
      {prepared?.duplicate && (
        <div className="notice" role="alert">
          This message matches an order confirmed in the last 24 hours.
          <label className="verified-check"><input type="checkbox" checked={repeat} disabled={pending}
            onChange={e => setRepeat(e.target.checked)}/>I want to create another order.</label>
        </div>
      )}
      <form id="draft" ref={form} hidden={!!manual} onChange={edited} onSubmit={preview}>
        <fieldset disabled={pending} className="draft-fields">
          <CustomerFields contacts={contacts} selected={selected} initial={suggestion}/>
          <ItemFields options={options} currency={currency} initial={suggestion?.lines} onRowsChanged={edited}/>
          <FulfillmentFields timeZone={timeZone} initial={suggestion}/>
          {suggestion?.payment && <Advance suggestion={suggestion} currency={currency} checked={verified} setChecked={setVerified}/>}
        </fieldset>
      </form>
      {manual && <Receipt quote={manual.quote}/>}
      {prepared && <div className="draft-summary" aria-live="polite">
        {review ? <>
          <div className="sales-heading grand-total">
            <strong>Order total</strong><strong>{money(review.quote.totalPaise, currency)}</strong>
          </div>
          <BalanceSummary quote={review.quote}/>
        </> : auto.error ? <p className="warning">{auto.error} <button className="text-link" onClick={edited}>Retry pricing</button></p>
          : <p>{auto.incomplete ? "Complete the required fields to see the total." : "Checking catalogue prices…"}</p>}
      </div>}
      {error && <p role="alert" className="warning">{error}</p>}
      <div className="sales-heading draft-actions">
        <button className="danger-link" disabled={pending} onClick={() => {
          if (!window.confirm("Discard this draft? Nothing will be saved.")) return;
          if (onDiscard) onDiscard();
          else window.location.replace("/orders");
        }}>Discard draft</button>
        <div className="sales-actions">
          {prepared || review ? <>
            {!prepared && <button key="edit" type="button" className="secondary" disabled={pending} onClick={e => { e.preventDefault(); setReview(null); setError(""); }}>Edit draft</button>}
            <button key="confirm" type="button" className="cta" disabled={!review || pending || (prepared?.duplicate && !repeat)} onClick={confirm}><Check size={17}/>{pending ? "Confirming…" : "Confirm order"}</button>
          </> : <button key="preview" className="cta" form="draft" type="submit" disabled={pending}>
            {pending ? "Checking prices…" : "Review order"} <ArrowRight size={17}/>
          </button>}
        </div>
      </div>
    </>
  );
}

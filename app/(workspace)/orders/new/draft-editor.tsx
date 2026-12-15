"use client";

import { useState, type FormEvent } from "react";
import { Check, ArrowRight } from "lucide-react";
import type { Customer, Draft, Order, Review } from "@/lib/orders/types";
import { orderRequest, RequestError } from "../request";
import { Receipt } from "../receipt";
import { CustomerFields } from "./customer-fields";
import { ItemFields, type Option } from "./item-fields";
import { FulfillmentFields } from "./fulfillment-fields";
import { readForm } from "./read-form";

type Props = { contacts: Customer[]; selected: string; currency: string; timeZone: string; options: Option[] };

export function DraftEditor({ contacts, selected, currency, timeZone, options }: Props) {
  const [review, setReview] = useState<(Review & { draft: Draft }) | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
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
    if (pending || !review) return;
    setPending(true);
    setError("");
    const { key, signature, draft } = review;
    try {
      const order = await orderRequest<Order>("", { key, signature, draft });
      window.location.replace("/orders/" + order.id);
    } catch (err) {
      if (err instanceof RequestError && err.status === 409) setReview(null);
      setError(err instanceof RequestError ? err.message : "Connection interrupted. Retry confirmation to check this order.");
      setPending(false);
    }
  }

  return (
    <>
      <h1>{review ? "Review order" : "New order"}</h1>
      <p>{review ? "Check the customer and catalogue prices before confirming." : "Nothing is saved until you confirm the order."}</p>
      <form id="draft" hidden={!!review} onSubmit={preview}>
        <fieldset disabled={pending} className="draft-fields">
          <CustomerFields contacts={contacts} selected={selected}/>
          <ItemFields options={options} currency={currency}/>
          <FulfillmentFields timeZone={timeZone}/>
        </fieldset>
      </form>
      {review && <Receipt quote={review.quote}/>}
      {error && <p role="alert" className="warning">{error}</p>}
      <div className="sales-heading draft-actions">
        <button className="danger-link" disabled={pending} onClick={() => {
          if (window.confirm("Discard this draft? Nothing will be saved.")) window.location.replace("/orders");
        }}>Discard draft</button>
        <div className="sales-actions">
          {review ? <>
            <button key="edit" type="button" className="secondary" disabled={pending} onClick={e => { e.preventDefault(); setReview(null); setError(""); }}>Edit draft</button>
            <button key="confirm" type="button" className="cta" disabled={pending} onClick={confirm}><Check size={17}/>{pending ? "Confirming…" : "Confirm order"}</button>
          </> : <button key="preview" className="cta" form="draft" type="submit" disabled={pending}>
            {pending ? "Checking prices…" : "Review order"} <ArrowRight size={17}/>
          </button>}
        </div>
      </div>
    </>
  );
}

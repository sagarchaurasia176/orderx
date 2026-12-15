"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Sparkles, ClipboardPaste, ArrowRight, MessageCircleQuestion } from "lucide-react";
import { localDay } from "@/lib/orders/format";
import { RequestError } from "../orders/request";
import { MessageDraft } from "./message-draft";
import { requestDraft } from "./request-draft";
import { AskForm } from "./ask-form";
import "./message.css";

type Props = {
  initial: number | null; configured: boolean; currency: string; timeZone: string; day: string;
};

export function MessageComposer({ initial, configured, currency, timeZone, day }: Props) {
  const [asking, setAsking] = useState(false);
  const [left, setLeft] = useState(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [allowAI, setAllowAI] = useState(true);
  const [result, setResult] = useState<Awaited<ReturnType<typeof requestDraft>> | null>(null);
  const retry = useRef("");
  const input = useRef<HTMLTextAreaElement>(null);
  const returnFocus = useRef(false);
  useEffect(() => {
    if (!asking && !result && returnFocus.current) {
      input.current?.focus();
      returnFocus.current = false;
    }
  }, [asking,result]);
  const enabled = configured && left !== null && left > 0;
  const ai = enabled && allowAI;

  useEffect(() => {
    const timer = setInterval(() => {
      if (localDay(new Date().toISOString(), timeZone) !== day) {
        clearInterval(timer);
        setLeft(20);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [day, timeZone]);

  useEffect(() => {
    if (!result) return;
    const editor = document.getElementById("message-draft");
    editor?.focus({ preventScroll: true });
    editor?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [result]);

  function change(value: string) {
    setMessage(value);
    retry.current = "";
    setError(value.length > 3000 ? "The message is too long. Shorten it to 3,000 characters before generating." : "");
  }

  async function submit(text: string) {
    if (busy || !text.trim() || text.length > 3000) return;
    setBusy(true);
    setError("");
    try {
      retry.current ||= crypto.randomUUID();
      const response = await requestDraft(text, retry.current, ai);
      setLeft(response.prepared.remaining);
      setResult(response);
      retry.current = "";
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Connection interrupted. Your message is still here. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function openDraft(question: string) {
    if (!message.trim()) change(question.replace(/^(?:start|create|make|add|open)?\s*(?:a )?new order\b[\s:,-]*/i,""));
    returnFocus.current = true;
    setAsking(false);
  }

  if (result) return (
    <MessageDraft {...result} message={message} currency={currency} timeZone={timeZone}
      discard={() => {
        returnFocus.current = true;
        setResult(null);
        change("");
      }}/>
  );
  return (
    <section className="panel composer" aria-label="Order tools">
      <div className="sales-heading">
        <div className="mode-switch" role="group" aria-label="Choose a tool">
          <button type="button" disabled={busy} aria-pressed={!asking} onClick={() => setAsking(false)}>
            <ClipboardPaste size={17}/> Order from a message
          </button>
          <button type="button" disabled={busy} aria-pressed={asking} onClick={() => setAsking(true)}>
            <MessageCircleQuestion size={17}/> Ask OrderX
          </button>
        </div>
        <p className="usage">{left === null ? "Usage unavailable" : left + " of 20 AI requests left"} · Resets at midnight ({timeZone})</p>
      </div>
      {asking ? <AskForm enabled={enabled} busy={busy} setBusy={setBusy} update={setLeft} openDraft={openDraft}/> : <>
      {enabled && <label className="paste-choice">
        <input type="checkbox" disabled={busy} checked={allowAI} onChange={e => setAllowAI(e.target.checked)}/>
        Use Eden AI to fill the form
      </label>}
      <p id="provider-disclosure">{ai
        ? "Generate draft sends this message to Eden AI and its model provider. Remove sensitive details first."
        : "Generate draft uses your catalogue locally. Nothing is sent to Eden AI."}</p>
      {!enabled && <p className="notice">{!configured ? "Eden AI isn’t configured." : left === 0 ? "Daily AI limit reached." : "AI usage couldn’t be checked."} Local matching is on.</p>}
      <label htmlFor="order-message">Customer message</label>
      <textarea id="order-message" ref={input} rows={3} value={message}
        readOnly={busy} aria-describedby="provider-disclosure"
        placeholder="Paste or type an order in English, Hindi or Hinglish…"
        onChange={e => change(e.target.value)}/>
      <div className="sales-heading composer-meta"><p>{message.length} / 3,000</p></div>
      {error && <p role="alert" className="warning">{error}</p>}
      <div className="sales-heading composer-footer">
        <Link prefetch={false} className="text-link" href="/orders/new">Enter manually <ArrowRight size={16}/></Link>
        <button type="button" className="cta" aria-live="polite" disabled={busy || !message.trim() || message.length > 3000} onClick={() => submit(message)}>
          {ai && <Sparkles size={18}/>}{busy ? "Preparing draft…" : "Generate draft"}
        </button>
      </div>
      </>}
    </section>
  );
}

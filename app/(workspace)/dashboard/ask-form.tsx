"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import type { Reply } from "@/lib/reports/types";
import { orderRequest, RequestError } from "../orders/request";

type Props = {
  enabled: boolean; busy: boolean; setBusy: (state: boolean) => void;
  update: (left: number | null) => void; openDraft: (text: string) => void;
};
const samples = ["Sales today", "Collections this week", "Outstanding balances", "Best sellers", "Upcoming deliveries"];

export function AskForm({ enabled, busy, setBusy, update, openDraft }: Props) {
  const [question,setQuestion] = useState("");
  const [reply,setReply] = useState<Reply | null>(null);
  const [error,setError] = useState("");
  const [allow,setAllow] = useState(true);
  const requestId = useRef("");
  const input = useRef<HTMLInputElement>(null);
  const ai = enabled && allow;

  function change(value: string) {
    setQuestion(value);
    setReply(null);
    setError("");
    requestId.current = "";
  }

  async function submit() {
    if (busy || !question.trim()) return;
    setBusy(true);
    setReply(null);
    setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const result = await orderRequest<Reply>("/ask", { question, ai, requestId: requestId.current });
      update(result.remaining);
      setReply(result);
      requestId.current = "";
      if (result.answer.draft) openDraft(question);
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Reports are unavailable. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ask-form" onSubmit={event => { event.preventDefault(); void submit(); }}>
      {enabled && <label className="paste-choice">
        <input type="checkbox" checked={allow} disabled={busy} onChange={event => setAllow(event.target.checked)}/>
        Use Eden AI to interpret my question
      </label>}
      <p id="question-help">{ai
        ? "Ask sends only your question to Eden AI and its model provider. Leave out sensitive details. OrderX calculates the answer."
        : "Local mode supports the examples below and questions like “How much does Rahul owe?” Nothing is sent to Eden AI."}</p>
      <label htmlFor="question">Ask about your business</label>
      <div className="ask-entry">
        <input ref={input} id="question" aria-describedby="question-help" placeholder="How much is Rahul yet to pay?"
          maxLength={300} readOnly={busy} value={question} onChange={event => change(event.target.value)}/>
        <button className="cta" disabled={!question.trim() || busy}><Send size={16}/>{busy ? "Checking…" : "Ask"}</button>
      </div>
      <div className="ask-examples">
        {samples.map(example => <button type="button" key={example} disabled={busy} onClick={() => {
          change(example);
          input.current?.focus();
        }}>{example}</button>)}
      </div>
      {error && <p role="alert" className="warning">{error}</p>}
      <div aria-live="polite">
        {reply && <div className="ask-answer">
          <small>{reply.source}</small>
          <h3>{reply.answer.title}</h3>
          <p>{reply.answer.text}</p>
          {reply.answer.links?.map(link => <a className="text-link" key={link.href} href={link.href}>{link.label}<ArrowUpRight size={15}/></a>)}
        </div>}
      </div>
    </form>
  );
}

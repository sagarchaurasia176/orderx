import type { Prepared } from "@/lib/ai/types";
import { DraftEditor } from "../orders/new/draft-editor";

type Props = { prepared: Prepared; origin: string; message: string; currency: string; timeZone: string; discard: () => void };

export function MessageDraft({ prepared, origin, message, currency, timeZone, discard }: Props) {
  const { suggestion, options, contacts } = prepared;
  return (
    <section className="sales order-draft message-draft" id="message-draft" aria-label="Message draft" tabIndex={-1}>
      <aside className="panel source-message">
        <p role="status" className={"draft-origin" + (origin === "Eden AI draft" ? "" : " local")}>{origin}</p>
        <h2>Customer message</h2>
        <blockquote>{message}</blockquote>
        <p>Compare every line before confirming. Only catalogue prices are used.</p>
        {!!suggestion.warnings.length && <ul className="notice">
          {suggestion.warnings.map(warning => <li key={warning}>{warning}</li>)}
        </ul>}
      </aside>
      <div>
        <DraftEditor prepared={prepared} onDiscard={discard} contacts={contacts} selected=""
          options={options} currency={currency} timeZone={timeZone}/>
      </div>
    </section>
  );
}

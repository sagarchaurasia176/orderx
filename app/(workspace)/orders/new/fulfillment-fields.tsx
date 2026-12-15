import type { Suggestion } from "@/lib/ai/types";
import { useState } from "react";

export function FulfillmentFields({ timeZone, initial }: { timeZone: string; initial?: Suggestion }) {
  const [delivery, setDelivery] = useState(initial?.method === "Delivery");
  return (
    <section className="panel sales-card">
      <h2>Fulfilment</h2>
      <div className="fields">
        <label className="wide">Method
          <select name="fulfillment" required defaultValue={initial?.method ?? "Pickup"} onChange={e => setDelivery(e.target.value === "Delivery")}>
            {initial && !initial.method && <option value="" disabled>Choose a method</option>}
            <option>Pickup</option><option>Delivery</option>
          </select>
        </label>
        {delivery && <label className="wide">Delivery address
          <textarea name="address" defaultValue={initial?.address} maxLength={500} rows={2} required/>
        </label>}
        <label>Due date <span>(optional)</span><input type="date" name="dueDate" defaultValue={initial?.dueDate}/></label>
        <label>Time <span>({timeZone})</span><input type="time" name="dueTime" defaultValue={initial?.dueTime}/></label>
        <label className="wide">Notes <span>(optional)</span>
          <textarea name="notes" defaultValue={initial?.notes} maxLength={1000} rows={2} placeholder="e.g. Include a birthday message"/>
        </label>
      </div>
    </section>
  );
}

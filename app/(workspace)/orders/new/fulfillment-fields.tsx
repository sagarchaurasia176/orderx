import { useState } from "react";

export function FulfillmentFields({ timeZone }: { timeZone: string }) {
  const [delivery, setDelivery] = useState(false);
  return (
    <section className="panel sales-card">
      <h2>Fulfilment</h2>
      <div className="fields">
        <label className="wide">Method
          <select name="fulfillment" onChange={e => setDelivery(e.target.value === "Delivery")}>
            <option>Pickup</option><option>Delivery</option>
          </select>
        </label>
        {delivery && <label className="wide">Delivery address
          <textarea name="address" maxLength={500} rows={2} required/>
        </label>}
        <label>Due date <span>(optional)</span><input type="date" name="dueDate"/></label>
        <label>Time <span>({timeZone})</span><input type="time" name="dueTime"/></label>
        <label className="wide">Notes <span>(optional)</span>
          <textarea name="notes" maxLength={1000} rows={2} placeholder="e.g. Include a birthday message"/>
        </label>
      </div>
    </section>
  );
}

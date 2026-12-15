import type { Suggestion } from "@/lib/ai/types";
import { useState } from "react";
import type { Customer } from "@/lib/orders/types";

export function CustomerFields({ contacts, selected, initial }: { contacts: Customer[]; selected: string; initial?: Suggestion }) {
  const [id, select] = useState(selected);
  return (
    <section className="panel sales-card">
      <h2>Customer</h2>
      <div className="fields">
        {!!contacts.length && <label className="wide">Customer record
          <select name="customerId" value={id} onChange={e => select(e.target.value)}>
            <option value="">Create a new customer</option>
            {contacts.map(c => (
              <option key={c.id} value={c.id}>{c.name} · {c.phone || "No phone"} · #{c.id.slice(0, 8)}</option>
            ))}
          </select>
        </label>}
        {!id && <>
          <label>Name or handle<input name="name" defaultValue={initial?.name} maxLength={100} required placeholder="e.g. Rahul or @rahul"/></label>
          <label>Phone <span>(optional)</span><input type="tel" name="phone" defaultValue={initial?.phone} maxLength={24} placeholder="+91 98765 43210"/></label>
        </>}
      </div>
    </section>
  );
}

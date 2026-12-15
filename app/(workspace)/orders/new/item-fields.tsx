import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { money } from "@/lib/orders/format";

export type Option = { productId: string; variantId: string; label: string; price: number };

export function ItemFields({ options, currency }: { options: Option[]; currency: string }) {
  const [items, setItems] = useState([{ key: 0, variant: "" }]);
  const next = useRef(1);
  return (
    <section className="panel sales-card">
      <div className="sales-heading">
        <h2>Items</h2>
        <button type="button" className="text-link" disabled={items.length >= options.length}
          onClick={() => setItems([...items, { key: next.current++, variant: "" }])}>
          <Plus size={16}/> Add item
        </button>
      </div>
      {items.map(({ key, variant }, index) => (
        <div key={key} className="fields draft-line">
          <label>Product &amp; variant
            <select name="variant" required value={variant}
              onChange={e => setItems(items.map(row => row.key === key ? { key, variant: e.target.value } : row))}>
              <option value="" disabled>Select a product</option>
              {options.map(v => <option key={v.variantId} value={v.variantId}
                disabled={items.some(row => row.key !== key && row.variant === v.variantId)}>
                {v.label} · {money(v.price, currency)}
              </option>)}
            </select>
          </label>
          <label>Qty<input name="quantity" type="number" min={1} step={1} defaultValue={1} required/></label>
          {items.length > 1 && <button type="button" className="remove-line" aria-label={"Remove item " + (index + 1)}
            onClick={() => setItems(items.filter(row => row.key !== key))}><Trash2 size={17}/></button>}
        </div>
      ))}
    </section>
  );
}

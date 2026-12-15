import { useRef, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toPaise, type Product } from "@/lib/products/types";

type Row = { key: number; id?: string; label: string; price: string; available: boolean };

const blank = (key: number): Row => ({ key, label: "", price: "", available: true });

type Props = {
  product?: Product;
  currency: string;
  categories: string[];
  pending: boolean;
  error: string;
  close: () => void;
  save: (details: object) => void;
};

export function ProductForm({ product, currency, categories, pending, error, close, save }: Props) {
  const [rows, setRows] = useState<Row[]>(() => product?.variants.map((v, key) => ({
    key, id: v.id, available: v.available,
    label: v.label === "Default" && product.variants.length === 1 ? "" : v.label,
    price: (v.pricePaise / 100).toFixed(2).replace(/\.00$/, ""),
  })) ?? [blank(0)]);
  const nextKey = useRef(rows.length);

  function update(key: number, change: Partial<Row>) {
    setRows(rows.map(row => row.key === key ? { ...row, ...change } : row));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save({
      name: form.get("name"), category: form.get("category"), description: form.get("description"),
      variants: rows.map(({ id, label, price, available }) => ({
        id, label, pricePaise: toPaise(price), available,
      })),
    });
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={pending}>
        <div className="fields">
          <label>Product name
            <input required name="name" maxLength={100} defaultValue={product?.name} placeholder="e.g. Chocolate Cake"/>
          </label>
          <label>Category
            <input required name="category" maxLength={60} list="categories" defaultValue={product?.category} placeholder="e.g. Cakes"/>
            <datalist id="categories">{categories.map(c => <option key={c} value={c}/>)}</datalist>
          </label>
          <label className="wide">Description <span>(optional)</span>
            <textarea name="description" rows={2} maxLength={600} defaultValue={product?.description}
              placeholder="Give a short description of the product"/>
          </label>
        </div>
        <div className="price-heading">
          <h3>Pricing &amp; variants</h3>
          <button className="text-link" type="button" onClick={() => setRows([...rows, blank(nextKey.current++)])}>
            <Plus size={16}/> Add variant
          </button>
        </div>
        {rows.length === 1 && <p className="hint">Leave the variant name blank for a single price.</p>}
        {rows.map(({ key, label, available, price }, i) => (
          <div className="variant-input fields" key={key}>
            <label>Variant name
              <input value={label} placeholder={rows.length === 1 ? "Default" : "e.g. 500 g"} maxLength={60}
                required={rows.length > 1} onChange={e => update(key, { label: e.target.value })}/>
            </label>
            <label>Price ({currency})
              <input required inputMode="decimal" placeholder="0.00" value={price}
                onChange={e => update(key, { price: e.target.value })}/>
            </label>
            <div className="variant-foot wide">
              <label className="check">
                <input type="checkbox" checked={available} onChange={e => update(key, { available: e.target.checked })}/>
                Available
              </label>
              {rows.length > 1 && <button className="remove" type="button" aria-label={`Remove variant ${i+1}`}
                onClick={() => setRows(rows.filter(row => row.key !== key))}>
                <Trash2 size={15}/> Remove
              </button>}
            </div>
          </div>
        ))}
      </fieldset>
      {error && <p className="warning" role="alert">{error}</p>}
      <div className="editor-actions">
        <button type="button" disabled={pending} onClick={close}>Cancel</button>
        <button type="submit" className="cta" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Save product"}
        </button>
      </div>
    </form>
  );
}

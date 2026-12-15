import { money } from "@/lib/orders/format";
import type { Product } from "@/lib/products/types";
import { Archive, ArchiveRestore, CakeSlice, Package, Pencil, Shirt } from "lucide-react";
import { Grid } from "../records/grid";

function ProductIcon({ product }: { product: Product }) {
  const words = product.name + " " + product.category;
  const Icon = /cake|bakery|dessert/i.test(words) ? CakeSlice : /shirt|tee|clothing/i.test(words) ? Shirt : Package;
  return <span className="product-symbol" aria-hidden="true"><Icon size={23} strokeWidth={1.7}/></span>;
}

type Props = {
  products: Product[]; currency: string; disabled: boolean; reset: string;
  edit: (p: Product) => void; archive: (p: Product) => void;
  patch: (p: Product, data: object) => void;
};

export function ProductTable({ products, currency, disabled, reset, edit, archive, patch }: Props) {
  return <Grid label="Products" columns={["Product","Variant","Unit price","Availability","Category","Actions"]} reset={reset}>
    {products.map(product => product.variants.map((v,i) => (
      <tr key={product.id + v.id}>
        {!i && <th scope="rowgroup" rowSpan={product.variants.length} className="identity-cell">
          <div className="product-name"><ProductIcon product={product}/><div>
            <h2>{product.name}</h2>
            {product.description && <details><summary>Description</summary><p>{product.description}</p></details>}
          </div></div>
        </th>}
        <td>{v.label}</td>
        <td className="numeric"><strong>{money(v.pricePaise,currency)}</strong></td>
        <td className="variant-list">{product.archived ? <span className="archived">Archived</span> :
          <button type="button" role="switch" aria-checked={v.available} disabled={disabled}
            aria-label={product.name + " " + v.label + " availability"}
            onClick={() => patch(product,{ variantId: v.id, available: !v.available })}>
            <i aria-hidden="true"/>{v.available ? "Available" : "Unavailable"}
          </button>}
        </td>
        {!i && <td rowSpan={product.variants.length}>{product.category}</td>}
        {!i && <td rowSpan={product.variants.length}>
          <div className="item-actions">
            {!product.archived && <button disabled={disabled} aria-label={"Edit " + product.name}
              onClick={() => edit(product)}><Pencil size={16}/> Edit</button>}
            {product.archived ?
              <button disabled={disabled} aria-label={"Restore " + product.name}
                onClick={() => patch(product,{ archived: false })}><ArchiveRestore size={16}/> Restore</button> :
              <button disabled={disabled} aria-label={"Archive " + product.name}
                onClick={() => archive(product)}><Archive size={16}/> Archive</button>}
          </div>
        </td>}
      </tr>
    )))}
  </Grid>;
}

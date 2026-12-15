"use client";

import { useEffect, useRef, useState } from "react";
import { PackageOpen, Plus, Search, X } from "lucide-react";
import type { Product } from "@/lib/products/types";
import { DownloadExcel, Pager, RecordSearch } from "../records/controls";
import { useRecords } from "../records/use-records";
import type { cataloguePage } from "@/lib/products/store";
import { ProductTable } from "./product-table";
import { ProductForm } from "./product-form";

type Modal = { mode: "editor"; product?: Product } | { mode: "archive"; product: Product };

export function Catalogue({ initial, currency }: { initial: Awaited<ReturnType<typeof cataloguePage>>; currency: string }) {
  const { data,query,loading,error: readError,load,search,filter,paginate } = useRecords("catalogue",initial);
  const archived = query.view === "archived";
  const { categories, rows: filtered, total, page, size } = data;
  const term = query.q.trim();
  const [modal, setModal] = useState<Modal | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
  }, [modal]);

  function open(next: Modal) {
    setNotice("");
    setError("");
    setModal(next);
  }

  function close() {
    dialog.current?.close();
    setModal(null);
    setError("");
  }

  async function change(method: "POST" | "PUT" | "PATCH", data: object, product?: Product) {
    if (pending) return;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const url = product ? "/api/products/" + product.id : "/api/products";
      const response = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, version: product?.version }),
      });
      if (response.status === 401) return window.location.replace("/signin");
      const result = await response.json();
      if (!response.ok) return setError(result.error || "Couldn’t save the product.");
      const saved: Product = result.product;
      load(method === "POST" ? { view: "", q: "", page: 1 } : {});
      const action = saved.archived ? "archived" : product?.archived ? "restored" : product ? "updated" : "added";
      setNotice(saved.name + " " + action + ".");
      close();
    } catch {
      setError("Couldn’t save this change. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="catalogue-heading">
        <div>
          <h1>Product catalogue</h1>
          <p>Manage your products, prices and availability.</p>
        </div>
        <div className="sales-actions">
          <DownloadExcel kind="catalogue" total={total} disabled={loading || pending || !!readError} filters={{ q: term,view: query.view }}/>
          <button className="cta" disabled={pending} onClick={() => open({ mode: "editor" })}>
            <Plus size={20}/> Add product
          </button>
        </div>
      </div>
      <section className="panel product-list record-panel" aria-busy={loading} aria-label="Products">
        <div className="catalogue-tools">
          <div className="filters">
            {[false, true].map(flag => (
              <button key={String(flag)} aria-pressed={archived === flag}
                onClick={() => { filter(flag ? "archived" : ""); setNotice(""); setError(""); }}>
                {flag ? "Archived" : "Active"} <span>{flag ? data.archived : data.active}</span>
              </button>
            ))}
          </div>
          <RecordSearch label="Search products" placeholder="Search products or variants" value={query.q}
            change={value => { search(value); setNotice(""); }}/>
        </div>
        {notice && <p className="feedback" role="status">{notice}</p>}
        {error && !modal && <p className="warning" role="alert">{error}</p>}
        {readError ? <p role="alert" className="warning">{readError} <button onClick={() => load({})}>Retry</button></p> :
        !filtered.length ? (
          <div className="empty-orders">
            <div className="empty-art">{term ? <Search size={36}/> : <PackageOpen size={44} strokeWidth={1.6}/>}</div>
            <h2>{term ? "No matching products" : archived ? "No archived products" : "Add your first product"}</h2>
            <p>{term ? "Try a different name, category or variant." : archived ?
              "Products you archive will stay here until you restore them." :
              "Set a single price or add options like sizes and weights. You can change availability at any time."}</p>
            {term ? <button className="text-link" onClick={() => search("")}>Clear search</button> :
             !archived && <button className="text-link" onClick={() => open({ mode: "editor" })}>Create a product →</button>}
          </div>
        ) : (
          <>
            <ProductTable products={filtered} currency={currency} disabled={pending || loading}
              reset={[page,size,query.view].join("-")} edit={product => open({ mode: "editor",product })}
              archive={product => open({ mode: "archive",product })} patch={(product,details) => change("PATCH",details,product)}/>
            <Pager total={total} page={page} size={size} unit="products" disabled={pending || loading} change={paginate}/>
          </>
        )}
      </section>
      <dialog ref={dialog} aria-labelledby="product-title" className="product-dialog"
        onCancel={e => { e.preventDefault(); if (!pending) close(); }}>
        {modal && <>
          <div className="editor-top">
            <h2 id="product-title">{modal.mode === "archive" ? "Archive product?" : modal.product ? "Edit product" : "Add product"}</h2>
            <button className="close" aria-label="Close" disabled={pending} onClick={close}><X size={19}/></button>
          </div>
          {modal.mode === "archive" ? (
            <>
              <p><strong>{modal.product.name}</strong> will move out of your active catalogue. You can restore it later with its prices and variants intact.</p>
              {error && <p className="warning" role="alert">{error}</p>}
              <div className="editor-actions">
                <button disabled={pending} onClick={close}>Cancel</button>
                <button className="cta" disabled={pending} onClick={() => change("PATCH", { archived: true }, modal.product)}>Archive product</button>
              </div>
            </>
          ) : <ProductForm product={modal.product} currency={currency} categories={categories}
                pending={pending} error={error} close={close}
                save={details => change(modal.product ? "PUT" : "POST", details, modal.product)}/>}
        </>}
      </dialog>
    </>
  );
}

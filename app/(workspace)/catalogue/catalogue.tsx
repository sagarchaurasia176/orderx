"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, ArchiveRestore, CakeSlice, Package, PackageOpen, Pencil, Plus, Search, Shirt, X } from "lucide-react";
import type { Product } from "@/lib/products/types";
import { ProductForm } from "./product-form";

type Modal = { mode: "editor"; product?: Product } | { mode: "archive"; product: Product };

function ProductIcon({ product }: { product: Product }) {
  const words = product.name + " " + product.category;
  const Icon = /cake|bakery|dessert/i.test(words) ? CakeSlice : /shirt|tee|clothing/i.test(words) ? Shirt : Package;
  return <span className="product-symbol" aria-hidden="true"><Icon size={23} strokeWidth={1.7}/></span>;
}

export function Catalogue({ initial, currency }: { initial: Product[]; currency: string }) {
  const [products, setProducts] = useState(initial);
  const [archived, setArchived] = useState(false);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<Modal | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const activeCount = products.filter(p => !p.archived).length;
  const categories = [...new Set(products.map(p => p.category))].sort();
  const term = query.trim().toLowerCase();
  const filtered = products.filter(p => p.archived === archived &&
    [p.name, p.category, p.description, ...p.variants.map(v => v.label)].some(t => t.toLowerCase().includes(term)));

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
      setProducts(previous => [...previous.filter(p => p.id !== saved.id), saved]
        .sort((a, b) => a.name.localeCompare(b.name)));
      if (method !== "PATCH") {
        setArchived(false);
        setQuery("");
      }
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
        <button className="cta" disabled={pending} onClick={() => open({ mode: "editor" })}>
          <Plus size={20}/> Add product
        </button>
      </div>
      <section className="panel product-list" aria-label="Products">
        <div className="catalogue-tools">
          <div className="filters">
            {[false, true].map(flag => (
              <button key={String(flag)} aria-pressed={archived === flag}
                onClick={() => { setArchived(flag); setNotice(""); setError(""); }}>
                {flag ? "Archived" : "Active"} <span>{flag ? products.length - activeCount : activeCount}</span>
              </button>
            ))}
          </div>
          <label className="catalogue-search">
            <Search size={18}/>
            <input type="search" aria-label="Search products" placeholder="Search products or variants" value={query}
              onChange={event => { setQuery(event.target.value); setNotice(""); }}/>
          </label>
        </div>
        {notice && <p className="feedback" role="status">{notice}</p>}
        {error && !modal && <p className="warning" role="alert">{error}</p>}
        {!filtered.length ? (
          <div className="empty-orders">
            <div className="empty-art">{term ? <Search size={36}/> : <PackageOpen size={44} strokeWidth={1.6}/>}</div>
            <h2>{term ? "No matching products" : archived ? "No archived products" : "Add your first product"}</h2>
            <p>{term ? "Try a different name, category or variant." : archived ?
              "Products you archive will stay here until you restore them." :
              "Set a single price or add options like sizes and weights. You can change availability at any time."}</p>
            {term ? <button className="text-link" onClick={() => setQuery("")}>Clear search</button> :
             !archived && <button className="text-link" onClick={() => open({ mode: "editor" })}>Create a product →</button>}
          </div>
        ) : (
          <ul>
            {filtered.map(product => (
              <li key={product.id} className="catalogue-item">
                <div className="item-summary">
                  <ProductIcon product={product}/>
                  <div className="item-title">
                    <h2>{product.name}</h2>
                    <p>{product.category}</p>
                  </div>
                  <div className="item-actions">
                    {!archived && <button disabled={pending} aria-label={"Edit " + product.name}
                      onClick={() => open({ mode: "editor", product })}><Pencil size={16}/> Edit</button>}
                    {archived ?
                      <button disabled={pending} aria-label={"Restore " + product.name}
                        onClick={() => change("PATCH", { archived: false }, product)}><ArchiveRestore size={16}/> Restore</button> :
                      <button disabled={pending} aria-label={"Archive " + product.name}
                        onClick={() => open({ mode: "archive", product })}><Archive size={16}/> Archive</button>}
                  </div>
                </div>
                {product.description && <p className="description-text">{product.description}</p>}
                <ul className="variant-list">
                  {product.variants.map(v => (
                    <li key={v.id}>
                      <span>{v.label}</span>
                      <strong>{money.format(v.pricePaise / 100)}</strong>
                      {archived ? <span className="archived">Archived</span> :
                        <button type="button" role="switch" aria-checked={v.available} disabled={pending}
                          aria-label={product.name + " " + v.label + " availability"}
                          onClick={() => change("PATCH", { variantId: v.id, available: !v.available }, product)}>
                          <i aria-hidden="true"/>{v.available ? "Available" : "Unavailable"}
                        </button>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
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

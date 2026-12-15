"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileDown, Search } from "lucide-react";
import { lastPage, sizes, type RecordPage } from "@/lib/records/page";

export function DownloadExcel({ kind, filters, total, disabled }: {
  kind: "catalogue" | "customers" | "orders"; filters: Record<string,string>; total: number; disabled?: boolean;
}) {
  const params = new URLSearchParams({ ...filters, excel: "1" });
  const label = "Download all " + total.toLocaleString("en-IN") + " matching records as Excel";
  return <a download className="secondary download-excel" title={label}
    aria-disabled={disabled || !total} href={disabled || !total ? undefined : "/api/records/" + kind + "?" + params}>
    <FileDown size={17}/> Download Excel
  </a>;
}

export function RecordSearch({ label, placeholder, value, change }: {
  label: string; placeholder: string; value: string; change: (value: string) => void;
}) {
  return <label className="record-search"><Search size={18}/>
    <input type="search" aria-label={label} placeholder={placeholder} maxLength={100} value={value}
      onChange={event => change(event.target.value)}/>
  </label>;
}

type PagerProps = Pick<RecordPage<unknown>,"total" | "page" | "size"> & {
  unit: string; disabled?: boolean; change?: (page: number,size: number) => void;
};

export function Pager({ total, page, size, change, unit, disabled }: PagerProps) {
  const pages = lastPage(total,size);
  const format = (n: number) => n.toLocaleString("en-IN");
  const go = (p: number, limit = size) => {
    if (disabled || !Number.isInteger(p) || p < 1 || p > pages) return;
    if (change) return change(p,limit);
    const url = new URL(window.location.href);
    url.searchParams.set("page",String(p));
    url.searchParams.set("size",String(limit));
    window.location.assign(url);
  };
  if (!total) return null;
  return <div className="record-footer">
    <span aria-live="polite">{format((page-1)*size+1)}–{format(Math.min(page*size,total))} of {format(total)} {unit}</span>
    <label>Per page <select aria-label="Records per page" value={size} disabled={disabled} onChange={e => go(1,Number(e.target.value))}>
      {sizes.map(n => <option key={n}>{n}</option>)}
    </select></label>
    <div className="page-buttons" role="group" aria-label="Pagination">
      <button type="button" disabled={disabled || page === 1} aria-label="First page" onClick={() => go(1)}><ChevronsLeft size={17}/></button>
      <button type="button" disabled={disabled || page === 1} aria-label="Previous page" onClick={() => go(page-1)}><ChevronLeft size={17}/></button>
      <form key={page} onSubmit={event => {
        event.preventDefault();
        go(Number(new FormData(event.currentTarget).get("page")));
      }}>
        <input type="number" name="page" aria-label="Go to page" min={1} max={pages} required disabled={disabled}
          defaultValue={page} onFocus={e => e.target.select()} onBlur={e => {
            const value = e.currentTarget.valueAsNumber;
            if (e.currentTarget.validity.valid && value !== page) go(value);
            else e.currentTarget.value = String(page);
          }}/>
        <span>of {format(pages)}</span>
      </form>
      <button type="button" disabled={disabled || page === pages} aria-label="Next page" onClick={() => go(page+1)}><ChevronRight size={17}/></button>
      <button type="button" disabled={disabled || page === pages} aria-label="Last page" onClick={() => go(pages)}><ChevronsRight size={17}/></button>
    </div>
  </div>;
}

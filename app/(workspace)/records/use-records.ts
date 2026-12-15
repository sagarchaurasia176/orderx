"use client";

import { useEffect, useRef, useState } from "react";
import type { ListQuery, RecordPage } from "@/lib/records/page";

export function useRecords<T extends RecordPage<unknown>>(kind: "catalogue" | "customers", initial: T, initialView = "") {
  const [data,setData] = useState(initial);
  const [query,setQuery] = useState<ListQuery>({ page: initial.page, size: initial.size, q: "", view: initialView });
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    controller.current?.abort();
  },[]);

  function load(changes: Partial<ListQuery>, debounce = false) {
    if (timer.current) clearTimeout(timer.current);
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    const next = { ...query, ...changes };
    setQuery(next);
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ q: next.q, view: next.view, page: String(next.page), size: String(next.size) });
    async function request() {
      try {
        const response = await fetch("/api/records/" + kind + "?" + params, { signal: current.signal, cache: "no-store" });
        if (response.status === 401) return window.location.replace("/signin");
        if (!response.ok) throw Error();
        const result: T = await response.json();
        if (current.signal.aborted) return;
        if (kind === "customers" && next.view !== query.view) {
          const url = new URL(window.location.href);
          if (next.view) url.searchParams.set("view",next.view);
          else url.searchParams.delete("view");
          window.history.replaceState(null,"",url);
        }
        setData(result);
        setQuery({ ...next, page: result.page });
      } catch {
        if (!current.signal.aborted) setError("Couldn’t refresh the table.");
      } finally {
        if (!current.signal.aborted) setLoading(false);
      }
    }
    if (debounce) timer.current = setTimeout(request,250);
    else void request();
  }

  const search = (q: string) => load({ q, page: 1 },!!q);
  const filter = (view: string) => load({ view, page: 1 });
  const paginate = (page: number,size: number) => load({ page,size });
  return { data,query,loading,error,load,search,filter,paginate };
}

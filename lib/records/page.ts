export const sizes = [25,50,100];
export type ListQuery = { page: number; size: number; q: string; view: string };
export type RecordPage<T> = { rows: T[]; page: number; size: number; total: number };

export function parseList(params: URLSearchParams): ListQuery {
  const size = Number(params.get("size"));
  const page = Number(params.get("page"));
  return {
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page,100000) : 1,
    size: sizes.includes(size) ? size : sizes[0],
    q: (params.get("q") ?? "").trim().slice(0,100),
    view: params.get("view") ?? "",
  };
}

export function lastPage(total: number, size: number) {
  return Math.max(1,Math.ceil(total / size));
}

export function searchPattern(text: string) {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}

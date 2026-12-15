export class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function orderRequest<T>(path: string, data: object, method = "POST"): Promise<T> {
  const response = await fetch("/api/orders" + path, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  if (response.status === 401) window.location.replace("/signin");
  const result = await response.json();
  if (!response.ok) throw new RequestError(result.error || "Order request failed.", response.status);
  return result as T;
}

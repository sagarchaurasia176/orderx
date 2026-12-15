export class OrderError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function fields(input: unknown, allowed: string[]) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
    Object.keys(input).some(key => !allowed.includes(key))) {
    throw new OrderError("Unexpected order fields.");
  }
  return input as Record<string, unknown>;
}

export function positive(amount: unknown, message: string): number {
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 1) throw new OrderError(message);
  return amount;
}

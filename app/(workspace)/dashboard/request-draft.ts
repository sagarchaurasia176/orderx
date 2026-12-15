import type { Prepared } from "@/lib/ai/types";
import { orderRequest, RequestError } from "../orders/request";

export async function requestDraft(message: string, requestId: string, ai: boolean) {
  const input = { message, requestId };
  let origin = "Local catalogue match";
  if (ai) {
    try {
      const prepared = await orderRequest<Prepared>("/message", input);
      return { prepared, origin: "Eden AI draft" };
    } catch (error) {
      // Never retry authentication, ownership, validation or in-flight conflicts.
      if (!(error instanceof RequestError) || ![422, 429, 502, 503, 504].includes(error.status)) throw error;
      origin = error.status === 429 ? "AI limit reached" :
        error.status === 422 ? "AI result couldn’t be verified" : "Eden AI unavailable";
      origin += " · Matched locally";
    }
  }
  const prepared = await orderRequest<Prepared>("/message/local", input);
  return { prepared, origin };
}

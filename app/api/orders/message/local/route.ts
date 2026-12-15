import { orderEndpoint } from "@/lib/orders/endpoint";
import { messageDraft } from "@/lib/ai/message";

export function POST(request: Request) {
  return orderEndpoint(request, (owner, business, input) => messageDraft(owner, business, input, "local"));
}

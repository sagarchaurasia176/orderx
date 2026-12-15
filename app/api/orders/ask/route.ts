import { orderEndpoint } from "@/lib/orders/endpoint";
import { ask } from "@/lib/reports/ask";

export function POST(request: Request) {
  return orderEndpoint(request, ask);
}

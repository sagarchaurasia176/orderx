import { orderEndpoint } from "@/lib/orders/endpoint";
import { previewOrder } from "@/lib/orders/confirmation";

export function POST(request: Request) {
  return orderEndpoint(request, previewOrder);
}

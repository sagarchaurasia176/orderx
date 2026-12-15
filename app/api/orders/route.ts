import { orderEndpoint } from "@/lib/orders/endpoint";
import { confirmOrder } from "@/lib/orders/confirmation";
import { listOrders } from "@/lib/orders/read";

export function POST(request: Request) {
  return orderEndpoint(request, confirmOrder);
}

export function GET(request: Request) {
  return orderEndpoint(request, owner => listOrders(owner, Object.fromEntries(new URL(request.url).searchParams)));
}

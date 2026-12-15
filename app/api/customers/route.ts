import { orderEndpoint } from "@/lib/orders/endpoint";
import { customers } from "@/lib/customers/read";

export function GET(request: Request) {
  return orderEndpoint(request, owner => customers(owner));
}

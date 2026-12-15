import { orderEndpoint } from "@/lib/orders/endpoint";
import { findOrder } from "@/lib/orders/read";
import { changeOrder } from "@/lib/orders/changes";

export async function GET(request: Request, context: RouteContext<"/api/orders/[id]">) {
  const { id } = await context.params;
  return orderEndpoint(request, owner => findOrder(owner, id));
}

export async function PATCH(request: Request, context: RouteContext<"/api/orders/[id]">) {
  const { id } = await context.params;
  return orderEndpoint(request, (owner, _, input) => changeOrder(owner, id, input));
}

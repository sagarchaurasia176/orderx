import { orderEndpoint } from "@/lib/orders/endpoint";
import { customers } from "@/lib/customers/read";
import { listOrders } from "@/lib/orders/read";

export async function GET(request: Request, context: RouteContext<"/api/customers/[id]">) {
  const { id } = await context.params;
  return orderEndpoint(request, async owner => {
    const [customer] = await customers(owner, id);
    if (!customer) return null;
    const filters = Object.fromEntries(new URL(request.url).searchParams);
    return { customer, orders: await listOrders(owner, filters, id) };
  });
}

import { handleProducts } from "@/lib/products/handler";

async function handle(request: Request, context: RouteContext<"/api/products/[id]">) {
  return handleProducts(request, (await context.params).id);
}

export { handle as GET, handle as PUT, handle as PATCH };

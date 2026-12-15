import { handleProducts } from "@/lib/products/handler";

function handle(request: Request) {
  return handleProducts(request);
}

export { handle as GET, handle as POST };

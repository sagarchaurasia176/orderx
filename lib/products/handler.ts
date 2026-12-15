import "server-only";
import { currentOwner } from "@/lib/auth";
import { readBusiness } from "@/lib/business/store";
import { createProduct, listProducts, readProduct, updateProduct } from "./store";
import { fields, ProductError, validateChange, validateProduct } from "./validation";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function handleProducts(request: Request, id?: string) {
  const owner = await currentOwner();
  if (!owner) return json({ error: "Sign in to continue." }, 401);
  try {
    if (!await readBusiness(owner)) return json({ error: "Complete business setup first." }, 403);
    if (request.method === "GET") {
      return id ? json({ product: await readProduct(owner, id) }) : json({ products: await listProducts(owner) });
    }
    if (request.headers.get("origin") !== new URL(process.env.NEXTAUTH_URL!).origin) {
      return json({ error: "Invalid request origin." }, 403);
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return json({ error: "Expected JSON." }, 415);
    }
    const data: unknown = await request.json().catch(() => null);
    if (!id) return json({ product: await createProduct(owner, validateProduct(data)) }, 201);

    const product = await readProduct(owner, id);
    const { version, ...body } = fields(data, request.method === "PUT"
      ? ["version", "name", "category", "description", "variants"]
      : ["version", "archived", "variantId", "available"]);
    if (version !== product.version) throw new ProductError("This product has changed. Reload before editing.", 409);
    if (request.method === "PUT" && product.archived) throw new ProductError("Restore this product before editing.", 409);
    const changes = request.method === "PUT" ? validateProduct(body, product) : validateChange(body, product);
    return json({ product: await updateProduct(owner, product, changes) });
  } catch (error) {
    if (error instanceof ProductError) return json({ error: error.message }, error.status);
    return json({ error: "Couldn’t reach your catalogue. Please try again." }, 503);
  }
}

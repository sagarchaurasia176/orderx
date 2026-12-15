import { currentOwner } from "@/lib/auth";
import { readBusiness } from "@/lib/business/store";
import { customerPage } from "@/lib/customers/read";
import { localDay } from "@/lib/orders/format";
import { cataloguePage } from "@/lib/products/store";
import { parseList } from "@/lib/records/page";

function json(data: unknown, status = 200) {
  return Response.json(data,{ status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request, context: RouteContext<"/api/records/[kind]">) {
  const owner = await currentOwner();
  if (!owner) return json({ error: "Sign in to continue." },401);
  const { kind } = await context.params;
  const params = new URL(request.url).searchParams;
  const query = parseList(params);
  try {
    const business = await readBusiness(owner);
    if (!business) return json({ error: "Complete business setup first." },403);
    if (params.get("excel") === "1") {
      const { download } = await import("@/lib/records/workbook");
      const { catalogueSheet, customerSheet, orderSheet } = await import("@/lib/records/sheets");
      const date = localDay(new Date().toISOString(),business.timeZone);
      if (kind === "catalogue") return download(catalogueSheet(owner,query,business.currency),date);
      if (kind === "customers") return download(customerSheet(owner,query),date);
      if (kind === "orders") {
        const filters = { q: query.q, status: params.get("status") || "", date: params.get("date") || "" };
        return download(orderSheet(owner,filters,params.get("customer") || undefined),date);
      }
    }
    if (kind === "catalogue") return json(await cataloguePage(owner,query));
    if (kind === "customers") return json(await customerPage(owner,query));
    return json({ error: "Unknown table." },404);
  } catch {
    return json({ error: "Couldn’t load these records. Please try again." },503);
  }
}

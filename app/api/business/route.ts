import { currentOwner } from "@/lib/auth";
import { parseDetails } from "@/lib/business/details";
import { readBusiness, writeBusiness, zones } from "@/lib/business/store";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function handle(request: Request) {
  const owner = await currentOwner();
  if (!owner) return json({ error: "Sign in to continue." }, 401);
  try {
    if (request.method === "GET") return json({ business: await readBusiness(owner) });
    if (request.headers.get("origin") !== new URL(process.env.NEXTAUTH_URL!).origin) {
      return json({ error: "Invalid request origin." }, 403);
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return json({ error: "Expected JSON." }, 415);
    }
    const data = parseDetails(await request.json().catch(() => null), zones);
    if (typeof data === "string") return json({ error: data }, 400);
    const business = await writeBusiness(owner, data, request.method === "POST");
    return business ? json({ business }) : json({ error: "Finish setup first." }, 404);
  } catch {
    return json({ error: "Couldn’t reach your workspace. Please try again." }, 503);
  }
}

export { handle as GET, handle as POST, handle as PATCH };

import "server-only";
import { currentOwner, type Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { readBusiness } from "@/lib/business/store";
import { OrderError } from "./errors";

type Action = (owner: Owner, business: Details, input: unknown) => Promise<unknown>;

export async function orderEndpoint(request: Request, action: Action) {
  const reply = (body: unknown, status = 200) => Response.json(body, {
    status, headers: { "Cache-Control": "private, no-store" },
  });
  const owner = await currentOwner();
  if (!owner) return reply({ error: "Sign in to continue." }, 401);
  try {
    let data: unknown;
    if (request.method !== "GET") {
      if (request.headers.get("origin") !== new URL(process.env.NEXTAUTH_URL!).origin) {
        return reply({ error: "Invalid request origin." }, 403);
      }
      if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
        return reply({ error: "Expected JSON." }, 415);
      }
      data = await request.json().catch(() => null);
    }
    const business = await readBusiness(owner);
    if (!business) return reply({ error: "Complete business setup first." }, 403);
    const result = await action(owner, business, data);
    return result === null ? reply({ error: "Record not found." }, 404) : reply(result);
  } catch (error) {
    if (error instanceof OrderError) return reply({ error: error.message }, error.status);
    return reply({ error: "Couldn’t reach your orders. Please try again." }, 503);
  }
}

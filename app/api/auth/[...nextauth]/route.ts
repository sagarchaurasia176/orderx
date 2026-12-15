import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions, authReady } from "@/lib/auth";

async function handle(request: NextRequest, context: RouteContext<"/api/auth/[...nextauth]">) {
  if (!authReady()) {
    return Response.json({ error: "Sign-in is unavailable." }, { status: 503 });
  }
  return NextAuth(request, context, authOptions);
}

export { handle as GET, handle as POST };

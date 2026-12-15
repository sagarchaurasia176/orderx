import "server-only";
import { getServerSession, type NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export function authReady() {
  return Boolean(process.env.NEXTAUTH_URL && process.env.NEXTAUTH_SECRET &&
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

export const authOptions = {
  providers: [Google({
    clientId: process.env.AUTH_GOOGLE_ID ?? "",
    clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
  })],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    signIn({ account, profile }) {
      return account?.provider === "google" && !!profile?.sub &&
        profile.sub === account.providerAccountId && !!profile.email &&
        "email_verified" in profile && profile.email_verified === true;
    },
    jwt({ token, account }) {
      if (account) token.sub = account.providerAccountId;
      return token;
    },
    session({ session, token }) {
      return { ...session, user: { ...session.user, id: token.sub } };
    },
  },
  // OAuth errors can contain provider responses. Keep only the error code.
  logger: { error(code) { console.error("Auth.js", code); } },
} satisfies NextAuthOptions;

export async function currentOwner() {
  await connection();
  if (!authReady()) return null;
  const user = (await getServerSession(authOptions))?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, name: user.name || user.email, email: user.email };
}

export async function requireOwner() {
  const owner = await currentOwner();
  if (!owner) redirect("/signin");
  return owner;
}

export type Owner = Awaited<ReturnType<typeof requireOwner>>;

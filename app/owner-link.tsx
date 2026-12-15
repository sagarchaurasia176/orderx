import { authReady, currentOwner } from "@/lib/auth";
import { AuthButton, GoogleMark } from "./auth-buttons";

export async function OwnerLink() {
  if (await currentOwner()) return <a className="cta" href="/dashboard">Dashboard →</a>;
  if (authReady() && process.env.MONGODB_URI) return <AuthButton/>;
  return <a className="google-button" href="/signin"><GoogleMark/>Continue with Google</a>;
}

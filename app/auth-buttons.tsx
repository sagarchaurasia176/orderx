"use client";

import { signIn, signOut } from "next-auth/react";
import { useState } from "react";
import { LogOut } from "lucide-react";

export function AuthButton({ logout = false }: { logout?: boolean }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function run() {
    setPending(true);
    setFailed(false);
    try {
      if (logout) await signOut({ callbackUrl: "/" });
      else await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setFailed(true);
      setPending(false);
    }
  }
  return (
    <div>
      <button className={logout ? "logout" : "google-button"} disabled={pending} onClick={run}>
        {logout ? <LogOut size={17}/> : <GoogleMark/>}
        {pending ? "Please wait…" : logout ? "Sign out" : "Continue with Google"}
      </button>
      {failed && <p role="alert">Connection failed. Please try again.</p>}
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24">
      <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"/>
      <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"/>
      <path fill="#fbbc05" d="M5.84 14.11a6.61 6.61 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9Z"/>
      <path fill="#ea4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.54 10.54 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"/>
    </svg>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { authReady, currentOwner } from "@/lib/auth";
import { Brand } from "../brand";
import { AuthButton } from "../auth-buttons";
import "../workspace.css";

export const metadata = { title: "Owner sign-in · OrderX" };

async function SignIn({ searchParams }: PageProps<"/signin">) {
  if (await currentOwner()) redirect("/dashboard");
  const error = (await searchParams).error;
  return (
    <main className="workspace gate">
      <Brand/>
      <section className="panel gate-card">
        <div className="shop-icon"><Store size={30}/></div>
        <h1>Welcome to OrderX</h1>
        <p>Use your business Google account to open your workspace or set up a new one.</p>
        {error && <p className="warning" role="alert">Sign-in didn’t finish. Try again with a verified Google account.</p>}
        {authReady() && process.env.MONGODB_URI ? <AuthButton/> :
          <p className="notice" role="status">Owner sign-in is waiting for Google and database setup. You can still try the sample orders.</p>}
        <Link className="text-link" href="/#demo">Explore the sample orders →</Link>
      </section>
      <p>Customers don’t need an account.</p>
    </main>
  );
}

export default function Page(props: PageProps<"/signin">) {
  return <Suspense fallback={<p className="p-8">Opening sign-in…</p>}><SignIn {...props}/></Suspense>;
}

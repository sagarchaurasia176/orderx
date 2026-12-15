import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { Settings2, LayoutGrid, Package, ReceiptText, Users } from "lucide-react";
import { requireOwner, type Owner } from "@/lib/auth";
import { readBusiness } from "@/lib/business/store";
import { CatalogueView } from "./catalogue/catalogue-view";
import { Brand } from "../brand";
import { AuthButton } from "../auth-buttons";
import type { Details } from "@/lib/business/details";
import { Dashboard } from "./dashboard/dashboard";
import { BusinessSetup } from "./business-setup";
import "./sales.css";
import "../workspace.css";
import "./records/records.css";

export type ScreenProps = { owner: Owner; business: Details };
type Props = {
  view: "dashboard" | "catalogue" | "onboarding" | "settings" | "orders" | "customers";
  screen?: (props: ScreenProps) => ReactNode | Promise<ReactNode>;
};

export function Workspace(props: Props) {
  return (
    <Suspense fallback={<p className="p-8 text-center" role="status">Opening your workspace…</p>}>
      <PrivateView {...props}/>
    </Suspense>
  );
}

async function PrivateView({ view, screen: Screen }: Props) {
  const owner = await requireOwner();
  const business = await readBusiness(owner).catch(() => undefined);
  if (business === undefined) {
    return (
      <main className="workspace gate">
        <Brand/>
        <section className="panel gate-card">
          <h1>Workspace unavailable</h1>
          <p>We couldn’t load your business details. Please try again in a moment.</p>
          <a className="cta" href={`/${view}`}>Try again</a>
          <AuthButton logout/>
        </section>
      </main>
    );
  }
  if (!business && view !== "onboarding") redirect("/onboarding");
  if (business && view === "onboarding") redirect("/dashboard");

  return (
    <div className="workspace">
      <header>
        <div className="wrap flex items-center justify-between">
          <Brand/>
          {business && <nav aria-label="Workspace">
            <a href="/dashboard" aria-current={view === "dashboard" ? "page" : undefined}><LayoutGrid size={17}/> Dashboard</a>
            <Link prefetch={false} href="/orders" aria-current={view === "orders" ? "page" : undefined}><ReceiptText size={17}/> Orders</Link>
            <Link prefetch={false} href="/customers" aria-current={view === "customers" ? "page" : undefined}><Users size={17}/> Customers</Link>
            <a href="/catalogue" aria-current={view === "catalogue" ? "page" : undefined}><Package size={17}/> Catalogue</a>
            <a href="/settings" aria-current={view === "settings" ? "page" : undefined}><Settings2 size={17}/> Settings</a>
          </nav>}
          <AuthButton logout/>
        </div>
      </header>
      {Screen && business ? <Screen owner={owner} business={business}/> :
        view === "catalogue" && business ? <CatalogueView owner={owner} business={business}/> :
        view === "dashboard" && business ? <Dashboard owner={owner} business={business}/> :
        <BusinessSetup owner={owner} business={business}/>}
    </div>
  );
}

import { ArrowLeft, Store } from "lucide-react";
import type { Owner } from "@/lib/auth";
import { zones } from "@/lib/business/store";
import type { Details } from "@/lib/business/details";
import { BusinessForm } from "./business-form";

export function BusinessSetup({ owner, business }: { owner: Owner; business: Details | null }) {
  return (
    <main className="setup">
      {business ? <a className="text-link" href="/dashboard"><ArrowLeft size={16}/> Dashboard</a> :
        <span className="eyebrow inline-flex items-center gap-2"><Store size={16}/> Business setup</span>}
      <h1>{business ? "Business settings" : "Set up your business"}</h1>
      <p>{business ? "Manage your business details and regional preferences." : "Tell us a little about your business to create your private workspace."}</p>
      <BusinessForm business={business} owner={{ name: owner.name, email: owner.email }} zones={zones}/>
    </main>
  );
}

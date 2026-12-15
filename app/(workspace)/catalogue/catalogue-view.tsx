import type { Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { cataloguePage } from "@/lib/products/store";
import { Catalogue } from "./catalogue";

export async function CatalogueView({ owner, business }: { owner: Owner; business: Details }) {
  const products = await cataloguePage(owner).catch(() => null);
  return (
    <main className="overview catalogue">
      <p className="kicker">{business.name}</p>
      {products ? <Catalogue initial={products} currency={business.currency}/> :
        <section>
          <h1>Product catalogue</h1>
          <p role="alert">Your catalogue couldn’t load. Please refresh to try again.</p>
        </section>}
    </main>
  );
}

import Link from "next/link";
import { listProducts } from "@/lib/products/store";
import { orderOptions } from "@/lib/orders/options";
import { customers } from "@/lib/customers/read";
import { Workspace, type ScreenProps } from "../../workspace";
import { DraftEditor } from "./draft-editor";

export const metadata = { title: "New order · OrderX" };

export default function Page({ searchParams }: PageProps<"/orders/new">) {
  async function Create({ owner, business }: ScreenProps) {
    const [products, contacts, query] = await Promise.all([listProducts(owner), customers(owner), searchParams]);
    const options = orderOptions(products);
    const selected = contacts.find(c => c.id === query.customer)?.id ?? "";
    return (
      <main className="overview sales order-draft">
        <Link prefetch={false} href="/orders" className="text-link">← Orders</Link>
        {options.length ? <DraftEditor options={options} contacts={contacts} selected={selected}
          currency={business.currency} timeZone={business.timeZone}/> :
          <section className="panel empty-orders">
            <h2>No available products</h2>
            <p>Add a product or switch on an available variant before creating an order.</p>
            <a href="/catalogue" className="cta">Open catalogue</a>
          </section>}
      </main>
    );
  }
  return <Workspace view="orders" screen={Create}/>;
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { customers } from "@/lib/customers/read";
import { Workspace, type ScreenProps } from "../../workspace";
import { OrderList } from "../../orders/order-list";
import { CustomerBalance } from "../customer-balance";

export const metadata = { title: "Customer history · OrderX" };

export default function Page({ params, searchParams }: PageProps<"/customers/[id]">) {
  async function History({ owner }: ScreenProps) {
    const { id } = await params;
    const [customer] = await customers(owner, id);
    if (!customer) notFound();
    const { page,size } = await searchParams;
    return (
      <main className="overview sales">
        <Link prefetch={false} className="text-link" href="/customers">← Customers</Link>
        <div className="sales-heading customer-title">
          <div>
            <h1>{customer.name}</h1>
            <p>{customer.phone || "No phone"} · #{id.slice(0, 8)}</p>
          </div>
          <CustomerBalance customer={customer}/>
        </div>
        <div className="sales-heading">
          <h2>Order history ({customer.count})</h2>
          <a className="cta" href={"/orders/new?customer=" + id}>New order</a>
        </div>
        <OrderList owner={owner} filters={{ page: typeof page === "string" ? page : "", size: typeof size === "string" ? size : "" }} customerId={id}/>
      </main>
    );
  }
  return <Workspace view="customers" screen={History}/>;
}

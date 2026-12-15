import Link from "next/link";
import { Plus } from "lucide-react";
import { stages } from "@/lib/orders/types";
import { Workspace, type ScreenProps } from "../workspace";
import { OrderList } from "./order-list";

export const metadata = { title: "Orders · OrderX" };

export default function Page({ searchParams }: PageProps<"/orders">) {
  async function Orders({ owner, business }: ScreenProps) {
    const query = await searchParams;
    const get = (key: string) => typeof query[key] === "string" ? query[key] : "";
    const filters = { q: get("q"), status: get("status"), date: get("date"), page: get("page"), size: get("size") };
    return (
      <main className="overview sales">
        <p className="kicker">{business.name}</p>
        <div className="sales-heading">
          <h1>Orders</h1>
          <Link prefetch={false} className="cta" href="/orders/new"><Plus size={18}/> New order</Link>
        </div>
        <form className="fields order-filter" action="/orders">
          <label>Search<input name="q" type="search" maxLength={100} defaultValue={filters.q} placeholder="Order ID, customer or phone"/></label>
          <label>Status<select name="status" defaultValue={filters.status}>
            <option value="">All statuses</option>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select></label>
          <label>Order date<input name="date" type="date" defaultValue={filters.date}/></label>
          <div className="sales-actions"><button className="secondary">Apply</button><Link prefetch={false} className="text-link" href="/orders">Clear</Link></div>
        </form>
        <OrderList owner={owner} filters={filters}/>
      </main>
    );
  }
  return <Workspace view="orders" screen={Orders}/>;
}

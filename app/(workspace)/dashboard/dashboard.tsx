import { readReport } from "@/lib/reports/read";
import { Analytics } from "./analytics";
import "./analytics.css";
import { edenConfigured } from "@/lib/ai/eden";
import Link from "next/link";
import { Store, ReceiptText, Clock3, Package, Plus } from "lucide-react";
import { listOrders } from "@/lib/orders/read";
import { remaining, usageDay } from "@/lib/ai/usage";
import { MessageComposer } from "./message-composer";
import { OrderRows } from "../orders/order-rows";
import type { ScreenProps } from "../workspace";

export async function Dashboard({ owner, business }: ScreenProps) {
  const { id, day } = usageDay(owner.id, business.timeZone);
  const [recent, count, report] = await Promise.all([
    listOrders(owner, {}, undefined, 4).catch(() => null), remaining(id).catch(() => null),
    readReport(owner,business,day,"all",true).catch(() => null),
  ]);
  return (
    <main className="overview">
      <p className="kicker">Dashboard</p>
      <h1>{business.name}</h1>
      <div className="dashboard-action">
        <p>Welcome, {owner.name}. Your workspace is ready.</p>
        <div className="sales-actions">
          <a href="/catalogue" className="secondary"><Package size={18}/> Manage catalogue</a>
          <Link prefetch={false} href="/orders/new" className="cta"><Plus size={18}/> New order</Link>
        </div>
      </div>
      <MessageComposer day={day} initial={count} configured={edenConfigured()}
        currency={business.currency} timeZone={business.timeZone}/>
      {report ? <Analytics report={report} today={day} timeZone={business.timeZone} currency={business.currency}/> :
        <p className="warning" role="alert">Reports are unavailable. <a href="/dashboard" className="text-link">Try again</a></p>}
      <div className="overview-grid">
        {!recent ? <p className="warning">Recent orders are unavailable.</p> : recent.rows.length ? (
          <section className="panel recent">
            <div className="sales-heading"><h2>Recent orders</h2><Link prefetch={false} href="/orders" className="text-link">View all →</Link></div>
            <OrderRows rows={recent.rows}/>
          </section>
        ) : <section className="panel empty-orders">
          <div className="empty-art"><ReceiptText size={46} strokeWidth={1.5}/></div>
          <h2>No orders yet</h2>
          <p>Add products to your catalogue, then create your first order.</p>
          <Link prefetch={false} className="text-link" href="/orders/new">Create an order →</Link>
        </section>}
        <aside className="panel profile-card">
          <div className="shop-icon"><Store size={24}/></div>
          <h2>Business profile</h2>
          <dl>
            <dt>Category</dt><dd>{business.category}</dd>
            <dt>Currency</dt><dd>{business.currency}</dd>
            <dt><Clock3 size={15}/> Time zone</dt><dd>{business.timeZone}</dd>
          </dl>
          <a href="/settings" className="text-link">Edit business details →</a>
        </aside>
      </div>
    </main>
  );
}

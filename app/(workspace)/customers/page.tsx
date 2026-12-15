import Link from "next/link";
import { Plus } from "lucide-react";
import { customers } from "@/lib/customers/read";
import { Workspace, type ScreenProps } from "../workspace";
import { CustomerList } from "./customer-list";

export const metadata = { title: "Customers · OrderX" };

async function Directory({ owner, business }: ScreenProps) {
  return (
    <main className="overview sales">
      <p className="kicker">{business.name}</p>
      <div className="sales-heading">
        <h1>Customers</h1>
        <Link prefetch={false} className="cta" href="/orders/new"><Plus size={18}/> New order</Link>
      </div>
      <CustomerList customers={await customers(owner)}/>
    </main>
  );
}

export default function Page() {
  return <Workspace view="customers" screen={Directory}/>;
}

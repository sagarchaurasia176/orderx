import { customerPage } from "@/lib/customers/read";
import { parseList } from "@/lib/records/page";
import { Workspace, type ScreenProps } from "../workspace";
import { CustomerList } from "./customer-list";

export const metadata = { title: "Customers · OrderX" };

export default function Page({ searchParams }: PageProps<"/customers">) {
  async function Directory({ owner, business }: ScreenProps) {
    const { view } = await searchParams;
    const initialView = view === "due" || view === "clear" ? view : "";
    const initial = await customerPage(owner,parseList(new URLSearchParams({ view: initialView })));
    return (
      <main className="overview sales">
        <p className="kicker">{business.name}</p>
        <CustomerList initial={initial} initialView={initialView}/>
      </main>
    );
  }
  return <Workspace view="customers" screen={Directory}/>;
}

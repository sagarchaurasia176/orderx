import { notFound } from "next/navigation";
import { findOrder } from "@/lib/orders/read";
import { Workspace, type ScreenProps } from "../../workspace";
import { OrderDetail } from "./order-detail";

export const metadata = { title: "Order details · OrderX" };

export default function Page({ params }: PageProps<"/orders/[id]">) {
  async function Detail({ owner }: ScreenProps) {
    const { id } = await params;
    const order = await findOrder(owner, id);
    if (!order) notFound();
    return <OrderDetail initial={order}/>;
  }
  return <Workspace view="orders" screen={Detail}/>;
}

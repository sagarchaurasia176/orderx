import type { CustomerSummary } from "@/lib/orders/types";
import { money } from "@/lib/orders/format";

export function CustomerBalance({ customer }: { customer: CustomerSummary }) {
  return <div className="contact-due">
    <small>Open balance</small>
    {customer.balances.map(b => <strong key={b.currency}>{money(b.due, b.currency)}</strong>)}
  </div>;
}

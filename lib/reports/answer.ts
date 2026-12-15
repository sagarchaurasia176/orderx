import "server-only";
import type { Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { customers } from "@/lib/customers/read";
import { calendarDate, money } from "@/lib/orders/format";
import { readReport } from "./read";
import { bounds } from "./period";
import type { Intent } from "./intent";
import type { Answer } from "./types";

const unavailable = { title: "That question isn’t supported", text: "Try sales today, collections this week, upcoming deliveries, best sellers, order count or a customer’s balance." };

async function history(owner: Owner, name: string, question: string): Promise<Answer> {
  const key = name.trim().toLowerCase();
  const words = (text: string) => " " + text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu," ").trim() + " ";
  const query = words(question);
  const matches = (await customers(owner)).filter(c => {
    const label = c.name.toLowerCase();
    if (key) return label === key || label.startsWith(key + " ");
    const first = words(label).trim().split(" ")[0];
    return first && query.includes(" " + first + " ");
  });
  if (!matches.length) return { title: "No matching customer", text: "Check the name against your customer list." };
  if (matches.length > 1) return {
    title: "Which customer?", text: "Select the right record to see their history and balance.",
    links: matches.map(c => ({ label: c.name + " · " + (c.phone ? "ending " + c.phone.slice(-4) : "no phone") + " · #" + c.id.slice(0,8), href: "/customers/" + c.id })),
  };
  const [customer] = matches;
  const due = customer.balances.map(b => money(b.due,b.currency)).join(" + ");
  return { title: customer.name, text: due + " outstanding · " + customer.count + (customer.count === 1 ? " order" : " orders") + " on record.",
    links: [{ label: "View order history", href: "/customers/" + customer.id }] };
}

export async function answerFor(owner: Owner, business: Details, today: string, plan: Intent, question: string): Promise<Answer> {
  const { tool, period, customer } = plan;
  if (tool === "unsupported") return unavailable;
  if (tool === "new_order") return { title: "Start a draft", text: "Review the message and generate a draft in the order form.", draft: true };
  if (period !== "all" && ["open_orders","outstanding","customer_history"].includes(tool)) {
    return { title: "Historical balances aren’t available", text: "Ask for the current balance, open orders or a customer’s full history." };
  }
  if (tool === "customer_history") return history(owner, customer, question);
  if (period === "tomorrow" && tool !== "deliveries") return unavailable;
  const report = await readReport(owner,business,today,period);
  const label = bounds(today,period).label;
  const amount = (key: "sales" | "collected" | "outstanding" | "reconciliation") =>
    report.totals.map(t => money(t[key],t.currency)).join(" + ");
  const count = (key: "orders" | "open") => report.totals.reduce((total,t) => total + t[key],0);
  switch (tool) {
    case "sales":
      return { title: "Sales · " + label, text: amount("sales") + " in sales across " + count("orders") + (count("orders") === 1 ? " order." : " orders.") + " Collected " + amount("collected") + " by payment date." };
    case "collections":
      return { title: "Collections · " + label, text: amount("collected") + " received. Cancelled receipts for reconciliation: " + amount("reconciliation") + "." };
    case "orders":
      return { title: "Orders · " + label, text: String(count("orders")) + (count("orders") === 1 ? " order" : " orders") + ", excluding cancellations." };
    case "open_orders":
      return { title: "Open orders", text: count("open") + " awaiting completion." };
    case "outstanding":
      return { title: "Outstanding", text: amount("outstanding") + " due, including completed orders.", links: [{ label: "View customer balances", href: "/customers" }] };
    case "best_sellers":
      return { title: "Best sellers · " + label, text: report.sellers.map(p => p.name + " × " + p.units).join(" · ") || "No products sold in this period." };
    case "deliveries":
      return { title: "Upcoming deliveries" + (period === "all" ? "" : " · " + label),
        text: report.deliveries.length ? "Next scheduled deliveries in " + business.timeZone : "No upcoming deliveries in this period.",
        links: report.deliveries.map(d => ({ label: d.name + " · " + calendarDate(d.date) + " " + d.time + " · " + d.reference, href: "/orders/" + d.id })) };
    default: return unavailable;
  }
}

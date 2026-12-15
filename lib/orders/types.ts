export const stages = ["Confirmed", "Preparing", "Ready", "Completed", "Cancelled"] as const;
export type Stage = typeof stages[number];
export type Customer = { id: string; name: string; phone: string };
export type Item = { productId: string; variantId: string; quantity: number };
export type Draft = {
  customer: { id: string } | { name: string; phone: string };
  items: Item[];
  fulfillment: "Pickup" | "Delivery";
  address: string;
  dueDate: string;
  dueTime: string;
  notes: string;
  messageHash?: string;
  verifiedAdvancePaise?: number;
};

export type OrderLine = Item & {
  name: string;
  variant: string;
  unitPaise: number;
  linePaise: number;
};

export type Quote = Omit<Draft, "customer" | "items"> & {
  customer: Customer;
  items: OrderLine[];
  currency: string;
  timeZone: string;
  totalPaise: number;
};

export type Review = { quote: Quote; key: string; signature: string };
export type Payment = { amountPaise: number; recordedAt: string };
export type Order = Omit<Quote, "messageHash" | "verifiedAdvancePaise"> & {
  id: string;
  reference: string;
  status: Stage;
  createdAt: string;
  businessDate: string;
  payments: Payment[];
  version: number;
};

export type OrderRow = Pick<Order, "id" | "reference" | "customer" | "status" | "createdAt" | "businessDate" | "currency" | "totalPaise" | "payments" | "fulfillment">;
export type CustomerSummary = Customer & { count: number; balances: { currency: string; count: number; due: number; sales: number; paid: number; reconciliation: number }[] };

export type Totals = {
  currency: string; sales: number; collected: number; reconciliation: number;
  outstanding: number; orders: number; open: number;
};
export type DailySale = { day: string; currency: string; sales: number };
export type Delivery = { id: string; name: string; date: string; time: string; reference: string };
export type Seller = { id: string; name: string; units: number };
export type Frequent = { id: string; name: string; orders: number };
export type Report = {
  totals: Totals[];
  customers: number;
  daily: DailySale[];
  deliveries: Delivery[];
  sellers: Seller[];
  repeat: Frequent[];
};
export type Answer = {
  title: string;
  text: string;
  links?: { label: string; href: string }[];
  draft?: boolean;
};
export type Reply = { answer: Answer; remaining: number | null; source: string };

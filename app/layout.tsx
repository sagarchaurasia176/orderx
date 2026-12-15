import type { Metadata } from "next";
import "@fontsource-variable/manrope/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrderX — Turn customer messages into orders",
  description: "Try a sample chat order. See how OrderX helps small businesses review items, prices and balances before confirming.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN"><body>{children}</body></html>;
}

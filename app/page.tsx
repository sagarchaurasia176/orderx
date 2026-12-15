import {
  CirclePlay, ClipboardCheck, ClipboardPaste, History, IndianRupee,
  ListChecks, Store, Tags,
} from "lucide-react";
import { DemoProvider, OrderDemo, TrySample } from "./demo/order-demo";

import { Walkthrough } from "./demo/walkthrough";
import { Suspense } from "react";
import { Brand } from "./brand";
import { OwnerLink } from "./owner-link";

const steps = [
  { icon: ClipboardPaste, title: "Paste the message", text: "Copy a customer’s order from WhatsApp or Instagram and paste it into OrderX." },
  { icon: ListChecks, title: "Review the details", text: "Check sizes, quantities and catalogue prices. Fix anything the customer left unclear." },
  { icon: ClipboardCheck, title: "Confirm the order", text: "Give the draft a final check, then confirm it to keep a record of what’s due." },
];

const features = [
  { icon: Tags, title: "Catalogue pricing", text: "Use the price you set for each size or variant, even when the message leaves it out." },
  { icon: History, title: "Order history", text: "Find past orders by customer without scrolling back through weeks of chat." },
  { icon: IndianRupee, title: "Unpaid balances", text: "See what’s still due after each payment you verify, even for a completed order." },
];

export default function Home() {
  return (
    <DemoProvider>
      <header id="top">
        <div className="wrap flex items-center justify-between">
          <Brand/>
          <nav aria-label="Main" className="hidden md:flex items-center gap-10">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#demo">Live demo</a>
          </nav>
          <Suspense fallback={<a className="cta" href="/signin">Sign in</a>}><OwnerLink/></Suspense>
        </div>
      </header>
      <main>
        <div className="hero wrap grid items-center">
          <div className="intro">
            <p className="eyebrow inline-flex items-center gap-2"><Store size={17}/> Built for small businesses</p>
            <h1>Turn customer<br/> messages into<br/> <span>orders.
              <svg aria-hidden="true" viewBox="0 0 245 22" fill="none" preserveAspectRatio="none">
                <path d="M4 18C58 2 165 -1 238 13C168 7 78 7 4 20Z" fill="#34bb87" stroke="#34bb87" strokeWidth="3" strokeLinejoin="round"/>
              </svg>
            </span></h1>
            <p className="description">Paste a WhatsApp or Instagram message, review the items and prices, and confirm the order in one place.</p>
            <div className="actions flex items-center">
              <TrySample/>
              <a className="inline-flex items-center gap-2" href="#walkthrough"><CirclePlay size={19}/> Watch video</a>
            </div>
          </div>
          <OrderDemo/>
        </div>
        <Walkthrough/>
        <section id="how" className="how">
          <div className="wrap text-center">
            <h2>How it works</h2>
            <ol className="three grid md:grid-cols-3">
              {steps.map(({icon: Icon, title, text}, i) => (
                <li key={title}>
                  <div className="step-icon">
                    <Icon size={32} strokeWidth={1.8}/>
                    <span>{i + 1}</span>
                  </div>
                  <h3>{title}</h3><p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="features" className="wrap features">
          <h2>Keep track of every order</h2>
          <ul className="three grid md:grid-cols-3">
            {features.map(({icon: Icon, title, text}) => (
              <li key={title}>
                <Icon size={28} color="var(--green)"/>
                <h3>{title}</h3><p>{text}</p>
              </li>
            ))}
          </ul>
          <div className="closing flex flex-wrap items-center justify-between gap-6">
            <h2>See it with a sample order</h2>
            <TrySample/>
          </div>
        </section>
      </main>
      <footer className="wrap flex flex-wrap items-center justify-between gap-5">
        <Brand/>
        <a href="#demo">Back to the demo ↑</a>
      </footer>
    </DemoProvider>
  );
}

"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight, CakeSlice, Check, CheckCheck, Clock3,
  ReceiptText, RotateCcw, Shirt, X,
} from "lucide-react";
import { Avatar, ProductIcon } from "./artwork";
import { samples, lineTotal, orderTotal, price, type Sample } from "./samples";

type DemoState = {
  sample: Sample;
  choose: (sample: Sample) => void;
  open: () => void;
};

const Demo = createContext<DemoState | null>(null);

function useDemo() {
  const demo = useContext(Demo);
  if (!demo) throw new Error("Order samples require DemoProvider");
  return demo;
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sample, choose] = useState(samples[0]);
  const [confirmed, setConfirmed] = useState(false);
  const close = () => dialog.current?.close();
  function open() {
    setConfirmed(false);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  function changeStep(next: boolean) {
    setConfirmed(next);
    dialog.current?.querySelector<HTMLButtonElement>(".close")?.focus();
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <Demo.Provider value={{ sample, choose, open }}>
      {children}
      <dialog ref={dialog} aria-labelledby="review-title" className="review">
        <div className="flex items-center justify-between gap-2">
          <h2 id="review-title" className="text-xl font-extrabold">
            {confirmed ? "Sample confirmed" : "Review a sample"}
          </h2>
          <button aria-label="Close sample" onClick={close} className="close"><X size={21}/></button>
        </div>
        {confirmed ? (
          <div className="success text-center" role="status">
            <Check size={48} className="mx-auto"/>
            <p>{sample.customer} · {price(orderTotal(sample))} due</p>
            <p className="text-sm font-medium">This was a sample. No order was saved or sent.</p>
            <button className="cta" onClick={() => changeStep(false)}>
              <RotateCcw size={18}/> Try again
            </button>
          </div>
        ) : (
          <>
            <Picker name="review" />
            <Message sample={sample}/>
            <Receipt sample={sample}/>
            <p className="flex items-center gap-2 text-sm font-bold"><Clock3 size={16}/> Pickup · {sample.pickup}</p>
            {sample.note && <p className="mt-2 text-sm">{sample.note}</p>}
            <button className="cta w-full mt-5" onClick={() => changeStep(true)}>
              <Check size={18}/> Confirm sample
            </button>
            <p className="text-xs text-center mt-3">Sample data only. Nothing is saved or sent.</p>
          </>
        )}
      </dialog>
    </Demo.Provider>
  );
}

export function TrySample() {
  const { open } = useDemo();
  return <button className="cta" aria-haspopup="dialog" onClick={open}>Try a sample <ArrowRight size={19}/></button>;
}

function Picker({ name }: { name: string }) {
  const { sample, choose } = useDemo();
  return (
    <fieldset className="picker">
      <legend className="sr-only">Choose a sample order</legend>
      {samples.map((option) => {
        const Icon = option.shop === "Bakery" ? CakeSlice : Shirt;
        return (
          <label key={option.shop}>
            <input className="sr-only" type="radio" name={name} value={option.shop}
              checked={sample === option} onChange={() => choose(option)}/>
            <span><Icon size={17}/>{option.shop}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

function Message({ sample }: { sample: Sample }) {
  return (
    <div className="message">
      <div className="flex items-center gap-2.5">
        <Avatar shop={sample.shop}/>
        <strong className="font-extrabold">{sample.customer}</strong>
        <span className="ml-auto flex items-center gap-1 text-xs text-[#586863]">
          {sample.time} <CheckCheck size={17} color="#2084b2"/>
        </span>
      </div>
      <p>{sample.message}</p>
    </div>
  );
}

function Receipt({ sample }: { sample: Sample }) {
  return (
    <section aria-label="Order preview" className="receipt">
      <div className="receipt-heading flex items-center gap-2.5">
        <ReceiptText size={21} color="var(--green)"/> Order preview
        <span className="draft ml-auto">Draft</span>
      </div>
      <ul>
        {sample.items.map(item => (
          <li key={item.name} className="flex items-center">
            <ProductIcon image={item.image}/>
            <div className="grow">
              <p className="font-bold">{item.name}</p>
              <p className="details">{item.variant} · {item.quantity} × {price(item.unitPaise)}</p>
            </div>
            <span className="font-extrabold">{price(lineTotal(item))}</span>
          </li>
        ))}
      </ul>
      <div className="total flex items-center justify-between">
        Order total <strong aria-live="polite" aria-atomic="true">{price(orderTotal(sample))}</strong>
      </div>
    </section>
  );
}

export function OrderDemo() {
  const { sample } = useDemo();
  return (
    <section id="demo" aria-label="Interactive sample" className="demo">
      <div className="demo-top flex items-center justify-between">
        <span className="sample-label">Sample data</span>
        <Picker name="hero"/>
      </div>
      <div key={sample.shop} className="example">
        <Message sample={sample}/>
        <svg className="swoop" viewBox="0 0 90 90" fill="none" aria-hidden="true">
          <path d="M9 3C-5 42 29 58 47 40C62 23 31 16 29 40Q27 69 80 76M65 62L81 76L61 84" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <Receipt sample={sample}/>
      </div>
    </section>
  );
}

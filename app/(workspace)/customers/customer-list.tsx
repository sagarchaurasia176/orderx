"use client";

import { useState } from "react";
import type { CustomerSummary } from "@/lib/orders/types";
import { CustomerBalance } from "./customer-balance";

export function CustomerList({ customers }: { customers: CustomerSummary[] }) {
  const [query, setQuery] = useState("");
  const matches = customers.filter(contact =>
    [contact.name, contact.phone].some(value => value.toLowerCase().includes(query.trim().toLowerCase())));
  return (
    <>
      <div className="fields contact-search">
        <input type="search" aria-label="Find customers" placeholder="Search by name, handle or phone"
          value={query} onChange={event => setQuery(event.target.value)}/>
      </div>
      <section className="panel">
        {matches.length ? <ul className="contacts">
          {matches.map(customer => (
            <li key={customer.id}>
              <a href={"/customers/" + customer.id}>
                <span className="initial">{Array.from(customer.name)[0]?.toUpperCase()}</span>
                <div>
                  <strong>{customer.name}</strong>
                  <small>{customer.phone || "No phone"} · #{customer.id.slice(0, 8)}</small>
                </div>
                <span>{customer.count} {customer.count === 1 ? "order" : "orders"}</span>
                <CustomerBalance customer={customer}/>
              </a>
            </li>
          ))}
        </ul> : <div className="empty-orders">
          <h2>{customers.length ? "No matching customers" : "No customers yet"}</h2>
          <p>{customers.length ? "Try another name or phone number." : "Confirm an order to add a customer and start their history."}</p>
        </div>}
      </section>
    </>
  );
}

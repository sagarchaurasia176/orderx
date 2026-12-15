"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { categories, currencies, type Details } from "@/lib/business/details";

type Props = {
  business: Details | null;
  owner: { name: string; email: string };
  zones: string[];
};

export function BusinessForm({ business, owner, zones }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setPending(true);
    setSaved(false);
    setError("");
    try {
      const response = await fetch("/api/business", {
        method: business ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 401) return window.location.replace("/signin");
      const data = await response.json();
      if (!response.ok) return setError(data.error || "Please check your details.");
      if (!business) return window.location.replace("/dashboard");
      setSaved(true);
    } catch {
      setError("We couldn’t save your details. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="panel business-form" onSubmit={submit} onChange={() => setSaved(false)}>
      <div className="identity">
        <span className="initial">{Array.from(owner.name)[0]?.toUpperCase()}</span>
        <div className="min-w-0"><strong>{owner.name}</strong><p>{owner.email}</p></div>
        <span className="verified"><LockKeyhole size={14}/> Google account</span>
      </div>
      <fieldset disabled={pending}>
        <legend>Business details</legend>
        <div className="fields">
          <label className="wide">Business name
            <input name="name" required maxLength={100} autoComplete="organization"
              defaultValue={business?.name} placeholder="e.g. The Sunday Bakery"/>
          </label>
          <label>Category
            <select name="category" required defaultValue={business?.category ?? ""}>
              <option value="" disabled>Choose a category</option>
              {categories.map(label => <option key={label}>{label}</option>)}
            </select>
          </label>
          <label>Phone number <span>(optional)</span>
            <input type="tel" name="phone" maxLength={24} autoComplete="tel"
              defaultValue={business?.phone} placeholder="+91 98765 43210"/>
          </label>
          <label>Currency
            <select name="currency" required defaultValue={business?.currency ?? "INR"}>
              {currencies.map(code => <option key={code} value={code}>{code} · {new Intl.DisplayNames("en", { type: "currency" }).of(code)}</option>)}
            </select>
          </label>
          <label>Time zone
            <select name="timeZone" required defaultValue={business?.timeZone ?? "Asia/Kolkata"}>
              {zones.map(zone => <option key={zone}>{zone}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
      {error && <p className="warning" role="alert">{error}</p>}
      <div className="form-footer">
        {saved ? <span className="saved" role="status"><Check size={17}/> Changes saved</span> :
         business ? <a className="text-link" href="/dashboard">Back to dashboard</a> : <p>You can edit these details later.</p>}
        <button type="submit" className="cta" disabled={pending}>
          {pending ? "Saving…" : business ? "Save changes" : "Create workspace"} <ArrowRight size={18}/>
        </button>
      </div>
    </form>
  );
}

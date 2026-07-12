"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { formatCents } from "@/lib/money";
import { deliverySlots } from "@/lib/validation";

interface ApiError {
  error?: string;
  issues?: Array<{ path: string; message: string }>;
}

export default function CheckoutPage(): JSX.Element {
  const { lines, totals, refresh } = useCart();
  const router = useRouter();
  const [form, setForm] = useState({ label: "Home", line1: "", city: "", postcode: "", phone: "" });
  const [slot, setSlot] = useState<string>(deliverySlots[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>): void => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: form, deliverySlot: slot }),
    });
    const data = (await res.json()) as ApiError & { url?: string };
    if (!res.ok) {
      setBusy(false);
      // A 409 means an item just sold out under us — refresh cart so stock is accurate.
      if (res.status === 409) await refresh();
      setError(data.issues?.[0] ? `${data.issues[0].path}: ${data.issues[0].message}` : data.error ?? "Checkout failed.");
      return;
    }
    if (data.url) window.location.href = data.url;
    else router.push("/account");
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl">Nothing to check out.</h1>
        <p className="mt-2 text-pine/60">Your basket is empty.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-display text-4xl">Checkout</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_300px]">
        <form onSubmit={(e) => void submit(e)} className="card space-y-4 p-6">
          <h2 className="font-display text-2xl">Delivery address</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Address label
              <input required value={form.label} onChange={set("label")} className="field mt-1" placeholder="Home" /></label>
            <label className="block text-sm">Phone
              <input required value={form.phone} onChange={set("phone")} className="field mt-1" placeholder="+1 555 010 2030" /></label>
          </div>
          <label className="block text-sm">Street address
            <input required value={form.line1} onChange={set("line1")} className="field mt-1" placeholder="14 Orchard Lane" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">City
              <input required value={form.city} onChange={set("city")} className="field mt-1" /></label>
            <label className="block text-sm">Postcode
              <input required value={form.postcode} onChange={set("postcode")} className="field mt-1" /></label>
          </div>
          <h2 className="pt-2 font-display text-2xl">Delivery slot</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {deliverySlots.map((s) => (
              <label key={s} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${slot === s ? "border-moss bg-moss/5" : "border-mist"}`}>
                <input type="radio" name="slot" checked={slot === s} onChange={() => setSlot(s)} className="accent-moss" />
                {s}
              </label>
            ))}
          </div>
          {error && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Reserving your items…" : `Pay ${formatCents(totals.totalCents)} with Stripe (test)`}
          </button>
          <p className="text-center text-xs text-pine/50">Use Stripe test card 4242 4242 4242 4242, any future date, any CVC.</p>
        </form>
        <aside className="card h-fit p-6">
          <h2 className="font-display text-2xl">Order</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {lines.map((l) => (
              <li key={l.productId} className="flex justify-between gap-2">
                <span className="truncate">{l.name} × {l.quantity}</span>
                <span className="font-tag">{formatCents(l.unitPriceCents * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex justify-between border-t border-mist pt-3 font-medium">
            <span>Total</span><span className="font-tag">{formatCents(totals.totalCents)}</span>
          </p>
        </aside>
      </div>
    </div>
  );
}

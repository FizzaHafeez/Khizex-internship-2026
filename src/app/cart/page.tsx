"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useCart } from "@/components/CartProvider";
import { formatCents } from "@/lib/money";
import { ProductGridSkeleton } from "@/components/Skeletons";

const EmptyCart3D = dynamic(() => import("@/components/EmptyCart3D"), { ssr: false });

export default function CartPage(): JSX.Element {
  const { lines, totals, ready, setQuantity } = useCart();

  if (!ready) {
    return <div className="mx-auto max-w-4xl px-4 py-12"><ProductGridSkeleton /></div>;
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <EmptyCart3D />
        <h1 className="mt-6 font-display text-4xl">Your basket is empty.</h1>
        <p className="mt-3 text-pine/60">Fill it with something fresh — the produce aisle is a good place to start.</p>
        <Link href="/products" className="btn-primary mt-8">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="font-display text-4xl">Your basket</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <ul className="space-y-4">
          {lines.map((line) => (
            <li key={line.productId} className="card flex items-center gap-4 p-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist/40">
                <Image src={line.imageUrl} alt={line.name} fill sizes="80px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${line.slug}`} className="font-medium hover:underline">{line.name}</Link>
                <p className="text-sm text-pine/50">{formatCents(line.unitPriceCents)} / {line.unit}</p>
                {line.quantity > line.stock && (
                  <p className="text-sm font-medium text-beet">Only {line.stock} left in stock — reduce quantity to check out.</p>
                )}
              </div>
              <div className="flex items-center gap-2" aria-label={`Quantity of ${line.name}`}>
                <button type="button" onClick={() => void setQuantity(line.productId, line.quantity - 1)} className="btn-ghost h-9 w-9 p-0" aria-label="Decrease quantity">−</button>
                <span className="w-8 text-center font-tag">{line.quantity}</span>
                <button
                  type="button"
                  onClick={() => void setQuantity(line.productId, Math.min(line.quantity + 1, line.stock))}
                  disabled={line.quantity >= line.stock}
                  className="btn-ghost h-9 w-9 p-0"
                  aria-label="Increase quantity"
                >+</button>
              </div>
              <p className="w-20 text-right font-tag">{formatCents(line.unitPriceCents * line.quantity)}</p>
              <button type="button" onClick={() => void setQuantity(line.productId, 0)} className="text-sm text-beet hover:underline">Remove</button>
            </li>
          ))}
        </ul>
        <aside className="card h-fit p-6">
          <h2 className="font-display text-2xl">Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-tag">{formatCents(totals.subtotalCents)}</dd></div>
            <div className="flex justify-between"><dt>Tax (8%)</dt><dd className="font-tag">{formatCents(totals.taxCents)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="font-tag">{totals.deliveryCents === 0 ? "Free" : formatCents(totals.deliveryCents)}</dd></div>
            <div className="flex justify-between border-t border-mist pt-2 text-base font-medium"><dt>Total</dt><dd className="font-tag">{formatCents(totals.totalCents)}</dd></div>
          </dl>
          <Link href="/checkout" className="btn-primary mt-6 w-full">Check out</Link>
          <p className="mt-3 text-center text-xs text-pine/50">Free delivery over {formatCents(5000)}. Test payments via Stripe.</p>
        </aside>
      </div>
    </div>
  );
}

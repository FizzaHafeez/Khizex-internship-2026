"use client";

import { useState } from "react";
import { useCart, type CartLine } from "@/components/CartProvider";

export function AddToCartButton({
  product,
  compact = false,
}: {
  product: Omit<CartLine, "quantity">;
  compact?: boolean;
}): JSX.Element {
  const { add, lines } = useCart();
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const inCart = lines.find((l) => l.productId === product.productId)?.quantity ?? 0;
  const soldOut = product.stock <= 0;
  const maxed = inCart >= product.stock;

  async function handle(): Promise<void> {
    setBusy(true);
    await add(product, 1);
    setBusy(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <button
      type="button"
      onClick={() => void handle()}
      disabled={soldOut || maxed || busy}
      className={`btn-primary w-full ${compact ? "px-4 py-2 text-sm" : ""}`}
    >
      {soldOut ? "Sold out" : maxed ? "Max in cart" : added ? "Added ✓" : busy ? "Adding…" : "Add to cart"}
    </button>
  );
}

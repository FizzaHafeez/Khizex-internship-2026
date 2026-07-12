"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { computeTotals, type Totals } from "@/lib/money";

// Cart state that works for guests (localStorage) and signed-in users (DB via
// API). On first load after login, any guest cart is merged server-side, then
// local storage is cleared — the DB becomes the source of truth.

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  unit: string;
  unitPriceCents: number;
  quantity: number;
  stock: number;
}

interface CartContextValue {
  lines: CartLine[];
  totals: Totals;
  count: number;
  ready: boolean;
  add: (line: Omit<CartLine, "quantity">, quantity: number) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "verdura_guest_cart";

function readGuestCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(lines: CartLine[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
}

interface ServerCart {
  lines: CartLine[];
}

export function CartProvider({
  isAuthenticated,
  children,
}: {
  isAuthenticated: boolean;
  children: React.ReactNode;
}): JSX.Element {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      setLines(readGuestCart());
      setReady(true);
      return;
    }
    const guest = readGuestCart();
    if (guest.length > 0) {
      await fetch("/api/cart/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: guest.map((g) => ({ productId: g.productId, quantity: g.quantity })) }),
      });
      localStorage.removeItem(STORAGE_KEY);
    }
    const res = await fetch("/api/cart");
    if (res.ok) {
      const data = (await res.json()) as ServerCart;
      setLines(data.lines);
    }
    setReady(true);
  }, [isAuthenticated]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const persist = useCallback(
    async (productId: string, quantity: number, next: CartLine[]): Promise<void> => {
      setLines(next);
      if (isAuthenticated) {
        const res = await fetch("/api/cart", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        });
        if (res.ok) {
          const data = (await res.json()) as ServerCart;
          setLines(data.lines);
        }
      } else {
        writeGuestCart(next);
      }
    },
    [isAuthenticated],
  );

  const add = useCallback(
    async (line: Omit<CartLine, "quantity">, quantity: number): Promise<void> => {
      const existing = lines.find((l) => l.productId === line.productId);
      const nextQty = Math.min((existing?.quantity ?? 0) + quantity, line.stock);
      const next = existing
        ? lines.map((l) => (l.productId === line.productId ? { ...l, quantity: nextQty } : l))
        : [...lines, { ...line, quantity: nextQty }];
      await persist(line.productId, nextQty, next);
    },
    [lines, persist],
  );

  const setQuantity = useCallback(
    async (productId: string, quantity: number): Promise<void> => {
      const next = quantity <= 0
        ? lines.filter((l) => l.productId !== productId)
        : lines.map((l) => (l.productId === productId ? { ...l, quantity } : l));
      await persist(productId, quantity, next);
    },
    [lines, persist],
  );

  const value = useMemo<CartContextValue>(() => {
    return {
      lines,
      totals: computeTotals(lines),
      count: lines.reduce((n, l) => n + l.quantity, 0),
      ready,
      add,
      setQuantity,
      refresh,
    };
  }, [lines, ready, add, setQuantity, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { formatCents } from "@/lib/money";

// The live operations board — the assignment's core real-time requirement.
// Subscribes to Supabase Realtime postgres_changes on "Order" and "Product":
// new orders slide in, stock counts tick as customers buy, and low-stock
// alerts fire the moment a product crosses its threshold — no refresh.
// If Realtime isn't configured/reachable, it degrades to 10s polling.

export interface DashOrder {
  id: string;
  customer: string;
  totalCents: number;
  status: string;
  createdAt: string;
}

export interface DashProduct {
  id: string;
  name: string;
  stock: number;
  lowStockAt: number;
}

interface OrderRow {
  id: string;
  totalCents: number;
  status: string;
  createdAt: string;
}

interface ProductRow {
  id: string;
  name: string;
  stock: number;
  lowStockAt: number;
}

interface Alert {
  key: string;
  text: string;
}

export function LiveDashboard({
  initialOrders,
  initialProducts,
  initialToday,
}: {
  initialOrders: DashOrder[];
  initialProducts: DashProduct[];
  initialToday: { count: number; revenueCents: number };
}): JSX.Element {
  const [orders, setOrders] = useState<DashOrder[]>(initialOrders);
  const [products, setProducts] = useState<DashProduct[]>(initialProducts);
  const [today, setToday] = useState(initialToday);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [live, setLive] = useState(false);
  const flashRef = useRef<Set<string>>(new Set());
  const reduced = useReducedMotion();

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) return;

    const channel = supabase
      .channel("store-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "Order" }, (payload) => {
        const row = payload.new as OrderRow;
        setOrders((prev) => [
          { id: row.id, customer: "New customer", totalCents: row.totalCents, status: row.status, createdAt: row.createdAt },
          ...prev.slice(0, 24),
        ]);
        setToday((t) => ({ count: t.count + 1, revenueCents: t.revenueCents + row.totalCents }));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "Order" }, (payload) => {
        const row = payload.new as OrderRow;
        setOrders((prev) => prev.map((o) => (o.id === row.id ? { ...o, status: row.status } : o)));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "Product" }, (payload) => {
        const row = payload.new as ProductRow;
        flashRef.current.add(row.id);
        setTimeout(() => flashRef.current.delete(row.id), 1500);
        setProducts((prev) => {
          const before = prev.find((p) => p.id === row.id);
          if (before && before.stock > before.lowStockAt && row.stock <= row.lowStockAt) {
            setAlerts((a) => [
              { key: `${row.id}-${Date.now()}`, text: `${row.name} is low: ${row.stock} left (threshold ${row.lowStockAt}).` },
              ...a.slice(0, 4),
            ]);
          }
          return prev.map((p) => (p.id === row.id ? { ...p, stock: row.stock, lowStockAt: row.lowStockAt, name: row.name } : p));
        });
      })
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  // Polling fallback keeps the board honest even without Realtime.
  useEffect(() => {
    if (live) return;
    const t = setInterval(() => window.location.reload(), 10_000);
    return () => clearInterval(t);
  }, [live]);

  const lowStock = products.filter((p) => p.stock <= p.lowStockAt);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm">
        <span className={`h-2.5 w-2.5 rounded-full ${live ? "bg-moss" : "bg-mandarin"} ${reduced ? "" : "animate-pulse"}`} />
        <span className="font-tag text-pine/60">{live ? "live — updates stream in real time" : "reconnecting — falling back to 10s refresh"}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="font-tag text-xs uppercase tracking-wider text-moss">orders today</p>
          <p className="mt-2 font-display text-4xl">{today.count}</p>
        </div>
        <div className="card p-5">
          <p className="font-tag text-xs uppercase tracking-wider text-moss">revenue today</p>
          <p className="mt-2 font-display text-4xl">{formatCents(today.revenueCents)}</p>
        </div>
        <div className="card p-5">
          <p className="font-tag text-xs uppercase tracking-wider text-moss">low-stock items</p>
          <p className={`mt-2 font-display text-4xl ${lowStock.length > 0 ? "text-mandarin" : ""}`}>{lowStock.length}</p>
        </div>
      </div>

      <AnimatePresence>
        {alerts.map((a) => (
          <motion.div
            key={a.key}
            initial={reduced ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="card border-mandarin bg-mandarin/5 p-4 text-sm font-medium text-mandarin"
            role="status"
          >
            ⚠ {a.text}
          </motion.div>
        ))}
      </AnimatePresence>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-2xl">Incoming orders</h2>
          <ul className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {orders.map((o) => (
                <motion.li
                  key={o.id}
                  initial={reduced ? false : { opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between gap-3 rounded-xl border border-mist px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">#{o.id.slice(-6).toUpperCase()} · {o.customer}</p>
                    <p className="text-xs text-pine/50">{new Date(o.createdAt).toLocaleTimeString()}</p>
                  </div>
                  <span className="font-tag">{formatCents(o.totalCents)}</span>
                  <span className="font-tag text-xs text-pine/60">{o.status}</span>
                </motion.li>
              ))}
            </AnimatePresence>
            {orders.length === 0 && <li className="p-6 text-center text-sm text-pine/50">No orders yet today — they&apos;ll appear here the second they land.</li>}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-2xl">Live stock levels</h2>
          <ul className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
            {products.map((p) => {
              const low = p.stock <= p.lowStockAt;
              const flashing = flashRef.current.has(p.id);
              return (
                <li
                  key={p.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors duration-700 ${
                    flashing ? "border-moss bg-moss/10" : low ? "border-mandarin/60 bg-mandarin/5" : "border-mist"
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className={`font-tag ${low ? "font-medium text-mandarin" : ""}`}>
                    {p.stock === 0 ? "OUT" : `${p.stock} left`}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

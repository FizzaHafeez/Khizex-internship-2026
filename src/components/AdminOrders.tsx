"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCents } from "@/lib/money";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import type { OrderStatus } from "@prisma/client";

interface Row {
  id: string;
  customer: string;
  city: string;
  slot: string;
  totalCents: number;
  status: OrderStatus;
  createdAt: string;
  itemCount: number;
}

const statuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export function AdminOrders({ orders }: { orders: Row[] }): JSX.Element {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(id: string, status: OrderStatus): Promise<void> {
    setBusyId(id);
    setError(null);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusyId(null);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Update failed.");
      return;
    }
    router.refresh(); // customer's tracking page reflects this on next load; dashboard updates live
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl">Orders</h2>
      {error && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}
      {orders.length === 0 ? (
        <div className="card p-10 text-center text-sm text-pine/50">No orders yet — the board fills up as customers check out.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-mist font-tag text-xs uppercase tracking-wider text-pine/50">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Slot</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Move to</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-mist/60 last:border-0">
                  <td className="px-4 py-3 font-tag">#{o.id.slice(-6).toUpperCase()}</td>
                  <td className="max-w-[220px] truncate px-4 py-3">{o.customer}</td>
                  <td className="px-4 py-3 text-pine/60">{o.slot}</td>
                  <td className="px-4 py-3 font-tag">{o.itemCount}</td>
                  <td className="px-4 py-3 font-tag">{formatCents(o.totalCents)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Update status of order ${o.id}`}
                      className="field w-auto px-2 py-1 text-sm"
                      value={o.status}
                      disabled={busyId === o.id}
                      onChange={(e) => void setStatus(o.id, e.target.value as OrderStatus)}
                    >
                      {statuses.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

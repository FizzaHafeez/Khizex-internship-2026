"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCents } from "@/lib/money";

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  unit: string;
  stock: number;
  lowStockAt: number;
  categoryId: string;
  categoryName: string;
  nutrition: string | null;
}

const units = ["kg", "lb", "pack", "each", "dozen", "litre"] as const;

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  price: "",
  unit: "each" as string,
  stock: "0",
  lowStockAt: "5",
  categoryId: "",
};

export function AdminProducts({
  products,
  categories,
}: {
  products: AdminProduct[];
  categories: Array<{ id: string; name: string }>;
}): JSX.Element {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null); // null = closed, "new" = create
  const [form, setForm] = useState(emptyForm);
  const [bulk, setBulk] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate(): void {
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? "" });
    setError(null);
    setEditing("new");
  }

  function openEdit(p: AdminProduct): void {
    setForm({
      name: p.name,
      slug: p.slug,
      description: p.description,
      imageUrl: p.imageUrl,
      price: (p.priceCents / 100).toFixed(2),
      unit: p.unit,
      stock: String(p.stock),
      lowStockAt: String(p.lowStockAt),
      categoryId: p.categoryId,
    });
    setError(null);
    setEditing(p.id);
  }

  async function save(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      name: form.name,
      slug: form.slug,
      description: form.description,
      imageUrl: form.imageUrl,
      priceCents: Math.round(Number(form.price) * 100),
      unit: form.unit,
      stock: Number(form.stock),
      lowStockAt: Number(form.lowStockAt),
      categoryId: form.categoryId,
    };
    const res = await fetch(editing === "new" ? "/api/admin/products" : `/api/admin/products/${editing}`, {
      method: editing === "new" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string; issues?: Array<{ path: string; message: string }> };
      setError(data.issues?.[0] ? `${data.issues[0].path}: ${data.issues[0].message}` : data.error ?? "Save failed.");
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function remove(id: string, name: string): Promise<void> {
    if (!window.confirm(`Delete "${name}"? This can't be undone.`)) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  async function applyBulk(): Promise<void> {
    const adjustments = Object.entries(bulk)
      .map(([productId, v]) => ({ productId, delta: Number(v) }))
      .filter((a) => Number.isInteger(a.delta) && a.delta !== 0);
    if (adjustments.length === 0) return;
    setBusy(true);
    const res = await fetch("/api/admin/stock/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adjustments }),
    });
    setBusy(false);
    if (res.ok) {
      setBulk({});
      router.refresh();
    } else {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Bulk adjustment failed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">Products & inventory</h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => void applyBulk()} disabled={busy} className="btn-ghost text-sm">
            Apply stock deltas
          </button>
          <button type="button" onClick={openCreate} className="btn-primary text-sm">New product</button>
        </div>
      </div>
      {error && !editing && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-mist font-tag text-xs uppercase tracking-wider text-pine/50">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Adjust ±</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-mist/60 last:border-0">
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3 text-pine/60">{p.categoryName}</td>
                <td className="px-4 py-3 font-tag">{formatCents(p.priceCents)}/{p.unit}</td>
                <td className={`px-4 py-3 font-tag ${p.stock <= p.lowStockAt ? "font-medium text-mandarin" : ""}`}>{p.stock}</td>
                <td className="px-4 py-3">
                  <input
                    value={bulk[p.id] ?? ""}
                    onChange={(e) => setBulk((b) => ({ ...b, [p.id]: e.target.value }))}
                    placeholder="+24"
                    inputMode="numeric"
                    aria-label={`Stock adjustment for ${p.name}`}
                    className="field w-20 px-2 py-1 text-sm"
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openEdit(p)} className="mr-3 text-moss hover:underline">Edit</button>
                  <button type="button" onClick={() => void remove(p.id, p.name)} className="text-beet hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing !== null && (
        <form onSubmit={(e) => void save(e)} className="card space-y-4 p-6">
          <h3 className="font-display text-2xl">{editing === "new" ? "New product" : "Edit product"}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Name
              <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="field mt-1" /></label>
            <label className="block text-sm">Slug
              <input required pattern="[a-z0-9-]+" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} className="field mt-1" /></label>
          </div>
          <label className="block text-sm">Description
            <input required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="field mt-1" /></label>
          <label className="block text-sm">Image URL
            <input required type="url" value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} className="field mt-1" /></label>
          <div className="grid gap-4 sm:grid-cols-4">
            <label className="block text-sm">Price ($)
              <input required inputMode="decimal" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="field mt-1" /></label>
            <label className="block text-sm">Unit
              <select value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} className="field mt-1">
                {units.map((u) => <option key={u} value={u}>{u}</option>)}
              </select></label>
            <label className="block text-sm">Stock
              <input required inputMode="numeric" value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} className="field mt-1" /></label>
            <label className="block text-sm">Low-stock alert at
              <input required inputMode="numeric" value={form.lowStockAt} onChange={(e) => setForm((f) => ({ ...f, lowStockAt: e.target.value }))} className="field mt-1" /></label>
          </div>
          <label className="block text-sm">Category
            <select value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))} className="field mt-1">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
          {error && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save product"}</button>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

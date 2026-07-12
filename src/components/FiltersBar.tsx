"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

// Filter + sort controls that write to the URL so results are shareable and
// server-rendered. All values are re-validated server-side with Zod.
export function FiltersBar({ categories }: { categories: Array<{ slug: string; name: string }> }): JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");

  function setParam(key: string, value: string): void {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.push(`/products?${next.toString()}`);
  }

  function applyPrice(e: React.FormEvent): void {
    e.preventDefault();
    const next = new URLSearchParams(params.toString());
    if (min) next.set("min", String(Math.round(Number(min) * 100)));
    else next.delete("min");
    if (max) next.set("max", String(Math.round(Number(max) * 100)));
    else next.delete("max");
    next.delete("page");
    router.push(`/products?${next.toString()}`);
  }

  return (
    <div className="card flex flex-wrap items-center gap-3 p-4">
      <select
        aria-label="Category"
        className="field w-auto"
        value={params.get("category") ?? ""}
        onChange={(e) => setParam("category", e.target.value)}
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>{c.name}</option>
        ))}
      </select>
      <select
        aria-label="Sort"
        className="field w-auto"
        value={params.get("sort") ?? "popular"}
        onChange={(e) => setParam("sort", e.target.value)}
      >
        <option value="popular">Most popular</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
        <option value="newest">Newest</option>
      </select>
      <form onSubmit={applyPrice} className="flex items-center gap-2">
        <input value={min} onChange={(e) => setMin(e.target.value)} inputMode="decimal" placeholder="Min $" aria-label="Minimum price" className="field w-24" />
        <input value={max} onChange={(e) => setMax(e.target.value)} inputMode="decimal" placeholder="Max $" aria-label="Maximum price" className="field w-24" />
        <button type="submit" className="btn-ghost px-4 py-2 text-sm">Apply</button>
      </form>
      <label className="ml-auto flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={params.get("inStock") === "true"}
          onChange={(e) => setParam("inStock", e.target.checked ? "true" : "")}
          className="h-4 w-4 accent-moss"
        />
        In stock only
      </label>
    </div>
  );
}

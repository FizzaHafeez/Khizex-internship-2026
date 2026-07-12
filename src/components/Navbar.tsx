"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionUser } from "@/lib/auth";
import { useCart } from "@/components/CartProvider";

export function Navbar({ user }: { user: SessionUser | null }): JSX.Element {
  const { count } = useCart();
  const router = useRouter();
  const [q, setQ] = useState("");

  async function logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  function search(e: React.FormEvent): void {
    e.preventDefault();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-mist bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="font-display text-2xl tracking-tight text-pine">
          Verdura<span className="text-mandarin">.</span>
        </Link>
        <form onSubmit={search} className="hidden flex-1 md:block">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search avocados, sourdough, cold brew…"
            aria-label="Search products"
            className="field max-w-md"
          />
        </form>
        <nav className="ml-auto flex items-center gap-2 text-sm">
          <Link href="/products" className="btn-ghost px-4 py-2">Shop</Link>
          {user?.role === "ADMIN" && <Link href="/admin" className="btn-ghost px-4 py-2">Admin</Link>}
          {user ? (
            <>
              <Link href="/account" className="btn-ghost px-4 py-2">Account</Link>
              <button type="button" onClick={() => void logout()} className="btn-ghost px-4 py-2">Sign out</button>
            </>
          ) : (
            <Link href="/login" className="btn-ghost px-4 py-2">Sign in</Link>
          )}
          <Link href="/cart" className="btn-primary px-4 py-2">
            Cart{count > 0 && <span className="font-tag text-xs">({count})</span>}
          </Link>
        </nav>
      </div>
    </header>
  );
}

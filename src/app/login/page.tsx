"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm(): JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = (await res.json()) as { error?: string; role?: string };
    if (!res.ok) {
      setBusy(false);
      setError(data.error ?? "Sign in failed.");
      return;
    }
    const next = params.get("next");
    router.push(next ?? (data.role === "ADMIN" ? "/admin" : "/"));
    router.refresh();
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="card mx-auto mt-10 max-w-md space-y-4 p-8">
      <h1 className="font-display text-3xl">Welcome back.</h1>
      <label className="block text-sm">Email
        <input type="email" required autoComplete="email" value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="field mt-1" /></label>
      <label className="block text-sm">Password
        <input type="password" required autoComplete="current-password" value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className="field mt-1" /></label>
      {error && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
      <p className="text-center text-sm text-pine/60">
        <Link href="/reset" className="hover:underline">Forgot password?</Link> · New here?{" "}
        <Link href="/signup" className="font-medium text-moss hover:underline">Create an account</Link>
      </p>
    </form>
  );
}

export default function LoginPage(): JSX.Element {
  return (
    <div className="px-4 pb-16">
      <Suspense><LoginForm /></Suspense>
    </div>
  );
}

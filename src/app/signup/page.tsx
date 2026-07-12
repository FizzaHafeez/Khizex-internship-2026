"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignupPage(): JSX.Element {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = (await res.json()) as { error?: string; issues?: Array<{ message: string }> };
    if (!res.ok) {
      setBusy(false);
      setError(data.issues?.[0]?.message ?? data.error ?? "Sign up failed.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="px-4 pb-16">
      <form onSubmit={(e) => void submit(e)} className="card mx-auto mt-10 max-w-md space-y-4 p-8">
        <h1 className="font-display text-3xl">Create your account.</h1>
        <label className="block text-sm">Full name
          <input required autoComplete="name" value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="field mt-1" /></label>
        <label className="block text-sm">Email
          <input type="email" required autoComplete="email" value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="field mt-1" /></label>
        <label className="block text-sm">Password
          <input type="password" required autoComplete="new-password" minLength={10} value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className="field mt-1" />
          <span className="mt-1 block text-xs text-pine/50">At least 10 characters, with upper, lower and a digit.</span></label>
        {error && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Creating…" : "Create account"}</button>
        <p className="text-center text-sm text-pine/60">
          Already shopping with us? <Link href="/login" className="font-medium text-moss hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}

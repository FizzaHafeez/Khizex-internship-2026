"use client";

import { useState } from "react";

export default function ResetRequestPage(): JSX.Element {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/auth/reset/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    setBusy(false);
    setMessage(data.message ?? data.error ?? "Done.");
  }

  return (
    <div className="px-4 pb-16">
      <form onSubmit={(e) => void submit(e)} className="card mx-auto mt-10 max-w-md space-y-4 p-8">
        <h1 className="font-display text-3xl">Reset your password.</h1>
        <p className="text-sm text-pine/60">Enter your email and we&apos;ll send a link that&apos;s valid for 30 minutes.</p>
        <label className="block text-sm">Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1" /></label>
        {message && <p className="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{message}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Sending…" : "Send reset link"}</button>
      </form>
    </div>
  );
}

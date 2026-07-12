"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResetConfirmPage({ params }: { params: { token: string } }): JSX.Element {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/reset/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: params.token, password }),
    });
    const data = (await res.json()) as { error?: string; issues?: Array<{ message: string }> };
    if (!res.ok) {
      setBusy(false);
      setError(data.issues?.[0]?.message ?? data.error ?? "Reset failed.");
      return;
    }
    router.push("/login");
  }

  return (
    <div className="px-4 pb-16">
      <form onSubmit={(e) => void submit(e)} className="card mx-auto mt-10 max-w-md space-y-4 p-8">
        <h1 className="font-display text-3xl">Choose a new password.</h1>
        <label className="block text-sm">New password
          <input type="password" required minLength={10} autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className="field mt-1" /></label>
        {error && <p role="alert" className="rounded-xl bg-beet/10 px-4 py-3 text-sm font-medium text-beet">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Saving…" : "Save new password"}</button>
      </form>
    </div>
  );
}

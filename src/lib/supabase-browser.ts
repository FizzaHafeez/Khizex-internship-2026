"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser-only Supabase client used exclusively for Realtime subscriptions
// on the admin dashboard. Data reads/writes always go through the API + Prisma.
let client: SupabaseClient | null = null;

export function getSupabaseBrowser(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  if (!client) client = createClient(url, anon, { auth: { persistSession: false } });
  return client;
}

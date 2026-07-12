import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Server-side gate for the whole admin surface. Every admin API route ALSO
// re-checks with requireRole("ADMIN") — pages and APIs are guarded independently.
export default async function AdminLayout({ children }: { children: React.ReactNode }): Promise<JSX.Element> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-tag text-xs uppercase tracking-[0.25em] text-moss">back of house</p>
          <h1 className="font-display text-4xl">Store operations</h1>
        </div>
        <nav className="flex gap-2 text-sm">
          <Link href="/admin" className="btn-ghost px-4 py-2">Live dashboard</Link>
          <Link href="/admin/products" className="btn-ghost px-4 py-2">Products</Link>
          <Link href="/admin/orders" className="btn-ghost px-4 py-2">Orders</Link>
        </nav>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}

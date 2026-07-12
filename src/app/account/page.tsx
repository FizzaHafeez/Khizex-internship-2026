import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listOrdersForUser } from "@/services/orders";
import { prisma } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

export const dynamic = "force-dynamic";

export default async function AccountPage(): Promise<JSX.Element> {
  const user = await requireUser();
  const [orders, addresses] = await Promise.all([
    listOrdersForUser(user.id),
    prisma.address.findMany({ where: { userId: user.id }, orderBy: { id: "desc" }, take: 5 }),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-display text-4xl">Hi, {user.name.split(" ")[0]}.</h1>
      <p className="mt-1 text-sm text-pine/60">{user.email}</p>

      <h2 className="mt-10 font-display text-2xl">Your orders</h2>
      {orders.length === 0 ? (
        <div className="card mt-4 p-8 text-center">
          <p className="text-pine/60">No orders yet — your history will appear here after your first checkout.</p>
          <Link href="/products" className="btn-primary mt-4">Browse groceries</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <Link href={`/orders/${o.id}`} className="font-medium hover:underline">Order #{o.id.slice(-6).toUpperCase()}</Link>
                <p className="text-sm text-pine/50">{o.createdAt.toLocaleDateString()} · {o.items.length} item{o.items.length === 1 ? "" : "s"}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-tag">{formatCents(o.totalCents)}</span>
                <OrderStatusBadge status={o.status} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 font-display text-2xl">Saved addresses</h2>
      {addresses.length === 0 ? (
        <p className="mt-3 text-sm text-pine/60">Addresses you use at checkout are saved here.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="card p-4 text-sm">
              <p className="font-tag text-xs uppercase tracking-wider text-moss">{a.label}</p>
              <p className="mt-1">{a.line1}</p>
              <p className="text-pine/60">{a.city} {a.postcode} · {a.phone}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-8 text-xs text-pine/50">
        Payment details are never stored by Verdura — cards are handled entirely by Stripe.
      </p>
    </div>
  );
}

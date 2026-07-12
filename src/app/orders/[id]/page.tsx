import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatCents } from "@/lib/money";
import { OrderStatusBadge, statusSteps } from "@/components/OrderStatusBadge";

export const dynamic = "force-dynamic";

interface Props {
  params: { id: string };
  searchParams: { paid?: string; cancelled?: string };
}

export default async function OrderPage({ params, searchParams }: Props): Promise<JSX.Element> {
  const user = await requireUser();
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true, address: true },
  });
  // Owner-only access (admins have their own panel) — no IDOR via order id.
  if (!order || order.userId !== user.id) notFound();

  const activeIndex = statusSteps.indexOf(order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      {searchParams.paid && order.status !== "CANCELLED" && (
        <div className="card mb-6 border-moss bg-moss/5 p-5">
          <h2 className="font-display text-2xl text-moss">Payment received — thank you!</h2>
          <p className="mt-1 text-sm text-pine/70">A confirmation email is on its way. You can track this order below.</p>
        </div>
      )}
      {searchParams.cancelled && (
        <div className="card mb-6 border-mandarin bg-mandarin/5 p-5">
          <h2 className="font-display text-2xl text-mandarin">Payment not completed</h2>
          <p className="mt-1 text-sm text-pine/70">
            Your items are reserved for 30 minutes. If payment isn&apos;t completed, the order cancels itself and stock is released.
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">Order #{order.id.slice(-6).toUpperCase()}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-pine/60">
        Placed {order.createdAt.toLocaleString()} · Delivery: {order.deliverySlot}
      </p>

      {order.status !== "CANCELLED" && (
        <ol className="card mt-6 flex flex-wrap gap-x-6 gap-y-2 p-5 text-sm" aria-label="Order progress">
          {statusSteps.map((s, i) => (
            <li key={s} className={i <= activeIndex ? "font-medium text-moss" : "text-pine/40"}>
              {i <= activeIndex ? "●" : "○"} {s.replaceAll("_", " ").toLowerCase()}
            </li>
          ))}
        </ol>
      )}

      <ul className="card mt-6 divide-y divide-mist">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 p-4 text-sm">
            <span>{i.nameSnapshot} × {i.quantity}</span>
            <span className="font-tag">{formatCents(i.unitPriceCents * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="card mt-4 space-y-1 p-5 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-tag">{formatCents(order.subtotalCents)}</dd></div>
        <div className="flex justify-between"><dt>Tax</dt><dd className="font-tag">{formatCents(order.taxCents)}</dd></div>
        <div className="flex justify-between"><dt>Delivery</dt><dd className="font-tag">{order.deliveryCents === 0 ? "Free" : formatCents(order.deliveryCents)}</dd></div>
        <div className="flex justify-between border-t border-mist pt-2 text-base font-medium"><dt>Total</dt><dd className="font-tag">{formatCents(order.totalCents)}</dd></div>
      </dl>
      <p className="mt-4 text-sm text-pine/60">Delivering to {order.address.line1}, {order.address.city} {order.address.postcode}.</p>
      <Link href="/account" className="btn-ghost mt-8">View all orders</Link>
    </div>
  );
}

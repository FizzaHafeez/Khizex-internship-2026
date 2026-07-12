import { listAllOrders } from "@/services/orders";
import { AdminOrders } from "@/components/AdminOrders";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage(): Promise<JSX.Element> {
  const orders = await listAllOrders();
  return (
    <AdminOrders
      orders={orders.map((o) => ({
        id: o.id,
        customer: `${o.user.name} <${o.user.email}>`,
        city: o.address.city,
        slot: o.deliverySlot,
        totalCents: o.totalCents,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
        itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
      }))}
    />
  );
}

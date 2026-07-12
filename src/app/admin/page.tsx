import { prisma } from "@/lib/db";
import { LiveDashboard } from "@/components/LiveDashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage(): Promise<JSX.Element> {
  const since = new Date();
  since.setHours(0, 0, 0, 0);

  const [orders, products, todayAgg] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { user: { select: { name: true } } },
    }),
    prisma.product.findMany({ orderBy: { stock: "asc" }, select: { id: true, name: true, stock: true, lowStockAt: true } }),
    prisma.order.aggregate({
      where: { createdAt: { gte: since }, status: { not: "CANCELLED" } },
      _count: { id: true },
      _sum: { totalCents: true },
    }),
  ]);

  return (
    <LiveDashboard
      initialOrders={orders.map((o) => ({
        id: o.id,
        customer: o.user.name,
        totalCents: o.totalCents,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
      }))}
      initialProducts={products}
      initialToday={{ count: todayAgg._count.id, revenueCents: todayAgg._sum.totalCents ?? 0 }}
    />
  );
}

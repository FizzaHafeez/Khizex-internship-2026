import type { Order, OrderItem, OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { computeTotals } from "@/lib/money";
import { reserveStock } from "@/services/stock";

export { OutOfStockError } from "@/services/stock";
export type { StockTx } from "@/services/stock";

export interface DeliveryAddressInput {
  label: string;
  line1: string;
  city: string;
  postcode: string;
  phone: string;
}

export type OrderWithItems = Order & { items: OrderItem[] };

export async function placeOrder(
  userId: string,
  address: DeliveryAddressInput,
  deliverySlot: string,
): Promise<OrderWithItems> {
  return prisma.$transaction(
    async (tx) => {
      const cart = await tx.cartItem.findMany({ where: { userId }, include: { product: true } });
      if (cart.length === 0) throw new Error("Your cart is empty.");

      // Prices come from the DB inside the transaction — never from the client.
      const lines = cart.map((c) => ({
        productId: c.productId,
        name: c.product.name,
        quantity: c.quantity,
        unitPriceCents: c.product.priceCents,
      }));

      await reserveStock(tx, lines);

      const totals = computeTotals(lines);
      const savedAddress = await tx.address.create({ data: { userId, ...address } });

      const order = await tx.order.create({
        data: {
          userId,
          addressId: savedAddress.id,
          status: "PENDING",
          deliverySlot,
          ...totals,
          items: {
            create: lines.map((l) => ({
              productId: l.productId,
              nameSnapshot: l.name,
              unitPriceCents: l.unitPriceCents,
              quantity: l.quantity,
            })),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({ where: { userId } });
      return order;
    },
    { isolationLevel: "ReadCommitted" },
  );
}

// Cancels an unpaid order and atomically returns its stock (used when a
// Stripe Checkout session expires or the customer abandons payment).
export async function cancelAndRestock(orderId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order || order.status !== "PENDING") return; // already handled — idempotent
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
  });
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
  return prisma.order.update({ where: { id: orderId }, data: { status } });
}

export async function listOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}

export const adminOrderInclude = {
  items: true,
  user: { select: { name: true, email: true } },
  address: true,
} satisfies Prisma.OrderInclude;

export async function listAllOrders() {
  return prisma.order.findMany({ include: adminOrderInclude, orderBy: { createdAt: "desc" }, take: 100 });
}

import { prisma } from "@/lib/db";
import { computeTotals, type Totals } from "@/lib/money";

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  unit: string;
  unitPriceCents: number;
  quantity: number;
  stock: number;
}

export interface CartView {
  lines: CartLine[];
  totals: Totals;
}

export async function getCart(userId: string): Promise<CartView> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { id: "asc" },
  });
  const lines: CartLine[] = rows.map((r) => ({
    productId: r.productId,
    slug: r.product.slug,
    name: r.product.name,
    imageUrl: r.product.imageUrl,
    unit: r.product.unit,
    unitPriceCents: r.product.priceCents,
    quantity: r.quantity,
    stock: r.product.stock,
  }));
  return { lines, totals: computeTotals(lines) };
}

// quantity 0 removes the line; otherwise upsert. Quantity is clamped to stock
// here as a courtesy, but the authoritative check is the atomic decrement at
// order time (services/orders.ts).
export async function setCartItem(userId: string, productId: string, quantity: number): Promise<void> {
  if (quantity <= 0) {
    await prisma.cartItem.deleteMany({ where: { userId, productId } });
    return;
  }
  const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  const clamped = Math.min(quantity, Math.max(product.stock, 1));
  await prisma.cartItem.upsert({
    where: { userId_productId: { userId, productId } },
    update: { quantity: clamped },
    create: { userId, productId, quantity: clamped },
  });
}

// Merge a guest's localStorage cart into the DB cart at login.
export async function mergeGuestCart(userId: string, items: Array<{ productId: string; quantity: number }>): Promise<void> {
  for (const item of items) {
    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId: item.productId } },
    });
    await setCartItem(userId, item.productId, (existing?.quantity ?? 0) + item.quantity);
  }
}

export async function clearCart(userId: string): Promise<void> {
  await prisma.cartItem.deleteMany({ where: { userId } });
}

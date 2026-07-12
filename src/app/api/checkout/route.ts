import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validation";
import { placeOrder } from "@/services/orders";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/ratelimit";

// Checkout flow:
// 1. Validate input (Zod) + rate limit.
// 2. Atomically reserve stock and create a PENDING order in one DB transaction.
// 3. Create a Stripe Checkout Session (test mode) from server-side prices.
// 4. Webhook confirms payment -> CONFIRMED; session expiry -> restock + CANCELLED.
// Card data never touches this server — Stripe hosts the payment page.
export async function POST(req: Request): Promise<NextResponse> {
  try {
    const limited = rateLimit(`checkout:${clientIp(req)}`, 6, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ error: "Too many checkout attempts. Please wait a moment." }, { status: 429 });
    }
    const user = await requireUser();
    const body = checkoutSchema.parse(await req.json());

    const order = await placeOrder(user.id, body.address, body.deliverySlot);

    const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: order.id,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      line_items: [
        ...order.items.map((i) => ({
          quantity: i.quantity,
          price_data: {
            currency: "usd",
            unit_amount: i.unitPriceCents,
            product_data: { name: i.nameSnapshot },
          },
        })),
        ...(order.taxCents > 0
          ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: order.taxCents, product_data: { name: "Tax" } } }]
          : []),
        ...(order.deliveryCents > 0
          ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: order.deliveryCents, product_data: { name: "Delivery" } } }]
          : []),
      ],
      success_url: `${base}/orders/${order.id}?paid=1`,
      cancel_url: `${base}/orders/${order.id}?cancelled=1`,
    });

    await prisma.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (err) {
    return handleApiError(err);
  }
}

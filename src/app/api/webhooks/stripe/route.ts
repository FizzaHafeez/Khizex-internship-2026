import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import { cancelAndRestock } from "@/services/orders";
import { sendOrderConfirmation } from "@/lib/email";

// Stripe retries webhooks and can deliver the same event more than once.
// Inserting the event id into WebhookEvent (primary key) first makes the whole
// handler idempotent: a duplicate delivery hits the unique constraint and is
// acknowledged without reprocessing — the same payment is never handled twice.
export async function POST(req: Request): Promise<NextResponse> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    await prisma.webhookEvent.create({ data: { id: event.id } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    throw err;
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderId = session.client_reference_id;
    if (orderId) {
      const order = await prisma.order.update({
        where: { id: orderId },
        data: { status: "CONFIRMED" },
        include: { items: true, user: { select: { email: true } } },
      });
      await sendOrderConfirmation(order.user.email, order);
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object;
    if (session.client_reference_id) {
      await cancelAndRestock(session.client_reference_id);
    }
  }

  return NextResponse.json({ received: true });
}

import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { formatCents } from "@/lib/money";

// Uses any test SMTP (e.g. Mailtrap). Without SMTP env vars it logs to the
// server console so the flow is still demonstrable locally.
function getTransport(): Transporter | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 587),
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

async function send(to: string, subject: string, html: string): Promise<void> {
  const transport = getTransport();
  if (!transport) {
    console.info(`[email:console-fallback] to=${to} subject="${subject}"`);
    return;
  }
  await transport.sendMail({ from: process.env.EMAIL_FROM ?? "Verdura <orders@verdura.test>", to, subject, html });
}

export async function sendOrderConfirmation(
  to: string,
  order: { id: string; totalCents: number; deliverySlot: string; items: Array<{ nameSnapshot: string; quantity: number; unitPriceCents: number }> },
): Promise<void> {
  const rows = order.items
    .map((i) => `<tr><td>${i.nameSnapshot}</td><td>x${i.quantity}</td><td>${formatCents(i.unitPriceCents * i.quantity)}</td></tr>`)
    .join("");
  await send(
    to,
    `Your Verdura order ${order.id.slice(-6).toUpperCase()} is confirmed`,
    `<h2>Thanks for your order</h2>
     <p>Delivery slot: <strong>${order.deliverySlot}</strong></p>
     <table>${rows}</table>
     <p>Total paid: <strong>${formatCents(order.totalCents)}</strong></p>`,
  );
}

export async function sendPasswordReset(to: string, resetUrl: string): Promise<void> {
  await send(
    to,
    "Reset your Verdura password",
    `<p>Someone requested a password reset for this address. This link expires in 30 minutes.</p>
     <p><a href="${resetUrl}">Reset your password</a></p>
     <p>If this wasn't you, you can ignore this email.</p>`,
  );
}

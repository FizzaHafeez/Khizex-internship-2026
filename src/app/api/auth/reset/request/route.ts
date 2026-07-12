import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { resetRequestSchema } from "@/lib/validation";
import { sendPasswordReset } from "@/lib/email";
import { handleApiError } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const limited = rateLimit(`reset:${clientIp(req)}`, 5, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
    }
    const body = resetRequestSchema.parse(await req.json());
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (user) {
      const token = randomBytes(32).toString("hex");
      await prisma.resetToken.create({
        data: {
          userId: user.id,
          tokenHash: createHash("sha256").update(token).digest("hex"),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
      const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      await sendPasswordReset(user.email, `${base}/reset/${token}`);
    }
    // Always the same response — no account enumeration via reset.
    return NextResponse.json({ ok: true, message: "If that email exists, a reset link is on its way." });
  } catch (err) {
    return handleApiError(err);
  }
}

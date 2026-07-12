import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const limited = rateLimit(`login:${clientIp(req)}`, 8, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ error: "Too many login attempts. Try again in a minute." }, { status: 429 });
    }
    const body = loginSchema.parse(await req.json());
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    // Same message for unknown email and wrong password — no account enumeration.
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    await createSession(user.id);
    return NextResponse.json({ ok: true, role: user.role });
  } catch (err) {
    return handleApiError(err);
  }
}

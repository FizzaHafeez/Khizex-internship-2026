import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { resetConfirmSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/api";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = resetConfirmSchema.parse(await req.json());
    const tokenHash = createHash("sha256").update(body.token).digest("hex");
    const token = await prisma.resetToken.findUnique({ where: { tokenHash } });
    if (!token || token.usedAt || token.expiresAt < new Date()) {
      return NextResponse.json({ error: "This reset link is invalid or has expired." }, { status: 400 });
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: token.userId }, data: { passwordHash: await hashPassword(body.password) } }),
      prisma.resetToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
      prisma.session.deleteMany({ where: { userId: token.userId } }), // log out everywhere
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

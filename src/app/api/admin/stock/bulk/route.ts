import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { bulkStockSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/api";

// Bulk stock adjustment (e.g. after a delivery arrives). Uses atomic
// increments in one transaction, so it composes safely with concurrent
// checkouts and with another admin adjusting at the same time.
export async function POST(req: Request): Promise<NextResponse> {
  try {
    await requireRole("ADMIN");
    const body = bulkStockSchema.parse(await req.json());
    await prisma.$transaction(async (tx) => {
      for (const adj of body.adjustments) {
        if (adj.delta >= 0) {
          await tx.product.update({ where: { id: adj.productId }, data: { stock: { increment: adj.delta } } });
        } else {
          const res = await tx.product.updateMany({
            where: { id: adj.productId, stock: { gte: -adj.delta } },
            data: { stock: { decrement: -adj.delta } },
          });
          if (res.count === 0) throw new Error("A negative adjustment would take stock below zero.");
        }
      }
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

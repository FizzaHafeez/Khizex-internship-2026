import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/api";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    await requireRole("ADMIN"); // server-side RBAC, never just hidden UI
    const body = productSchema.parse(await req.json());
    const product = await prisma.product.create({ data: body });
    return NextResponse.json(product, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

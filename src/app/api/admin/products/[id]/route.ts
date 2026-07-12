import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/api";

interface Params {
  params: { id: string };
}

export async function PATCH(req: Request, { params }: Params): Promise<NextResponse> {
  try {
    await requireRole("ADMIN");
    const body = productSchema.partial().parse(await req.json());
    const product = await prisma.product.update({ where: { id: params.id }, data: body });
    return NextResponse.json(product);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: Params): Promise<NextResponse> {
  try {
    await requireRole("ADMIN");
    await prisma.product.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

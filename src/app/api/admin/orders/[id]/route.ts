import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { orderStatusSchema } from "@/lib/validation";
import { updateOrderStatus } from "@/services/orders";
import { handleApiError } from "@/lib/api";

interface Params {
  params: { id: string };
}

export async function PATCH(req: Request, { params }: Params): Promise<NextResponse> {
  try {
    await requireRole("ADMIN");
    const body = orderStatusSchema.parse(await req.json());
    const order = await updateOrderStatus(params.id, body.status);
    return NextResponse.json(order);
  } catch (err) {
    return handleApiError(err);
  }
}

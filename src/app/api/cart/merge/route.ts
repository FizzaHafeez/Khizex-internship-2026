import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { cartMergeSchema } from "@/lib/validation";
import { getCart, mergeGuestCart } from "@/services/cart";
import { handleApiError } from "@/lib/api";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const body = cartMergeSchema.parse(await req.json());
    await mergeGuestCart(user.id, body.items);
    return NextResponse.json(await getCart(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

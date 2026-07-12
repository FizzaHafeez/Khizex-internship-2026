import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { cartItemSchema } from "@/lib/validation";
import { getCart, setCartItem } from "@/services/cart";
import { handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const user = await requireUser();
    return NextResponse.json(await getCart(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const body = cartItemSchema.parse(await req.json());
    await setCartItem(user.id, body.productId, body.quantity);
    return NextResponse.json(await getCart(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

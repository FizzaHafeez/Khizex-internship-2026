import { NextResponse } from "next/server";
import { productQuerySchema } from "@/lib/validation";
import { listProducts } from "@/services/catalog";
import { handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const url = new URL(req.url);
    const query = productQuerySchema.parse(Object.fromEntries(url.searchParams));
    const result = await listProducts(query);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

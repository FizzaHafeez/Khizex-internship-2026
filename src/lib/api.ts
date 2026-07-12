import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth";
import { OutOfStockError } from "@/services/stock";

// Consistent error envelope for every API route — no swallowed errors,
// no bare 500s, and no stack traces leaked to clients.
export function handleApiError(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Invalid input.", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) },
      { status: 400 },
    );
  }
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof OutOfStockError) {
    return NextResponse.json({ error: err.message, productId: err.productId }, { status: 409 });
  }
  console.error("[api]", err);
  return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
}

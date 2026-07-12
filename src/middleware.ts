import { NextResponse, type NextRequest } from "next/server";

// UX-level gate only: bounce visitors with no session cookie away from
// account/admin pages. Real authorization happens server-side in every
// route/page via requireUser()/requireRole() — this is not the security boundary.
export function middleware(req: NextRequest): NextResponse {
  const hasSession = req.cookies.has("verdura_session");
  const { pathname } = req.nextUrl;
  if (!hasSession && (pathname.startsWith("/admin") || pathname.startsWith("/account") || pathname.startsWith("/checkout"))) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account/:path*", "/checkout"] };

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySession } from "../../src/lib/session";

export function middleware(req: NextRequest) {
  const token =
    req.cookies.get("session")?.value;

  if (!token) {
    return NextResponse.redirect(
      new URL("/auth?mode=login", req.url)
    );
  }

  const session = verifySession(token);

  if (!session) {
    return NextResponse.redirect(
      new URL("/auth?mode=login", req.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
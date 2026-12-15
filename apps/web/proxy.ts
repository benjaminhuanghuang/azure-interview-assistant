// Route protection: anything matched below requires a signed-in session,
// and /admin additionally requires the "admin" App Role (see docs/auth.md).
// /login, /report/[token], and / are deliberately not matched — the first
// two need to be reachable without a session, by design.
import { NextResponse } from "next/server";
import { auth } from "@/auth";

export default auth((req) => {
  const { pathname } = req.nextUrl;

  if (!req.auth) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin") && !req.auth.user.roles?.includes("admin")) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/interview/:path*", "/playback/:path*", "/admin/:path*"],
};

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIES = [
  "refreshToken",
  "accessToken",
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
] as const;

/**
 * Only the presence of a session cookie is checked here. The access token is
 * short-lived (15 minutes); when it expires but the refresh token is still
 * alive, the session is still live. The API client refreshes it transparently
 * on the first 401, so proxy.ts must not sign the visitor out for that case.
 */
export function proxy(request: NextRequest) {
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));

  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};

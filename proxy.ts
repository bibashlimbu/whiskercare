import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const isAdminRoute = pathname.startsWith("/admin");
  const isUserRoute = pathname.startsWith("/user");
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/verify-email");

  const getRedirectUrl = (role: string | undefined) => {
    if (role === "admin") return new URL("/admin/dashboard", request.url);
    if (role === "user") return new URL("/user/dashboard", request.url);
    return new URL("/login", request.url);
  };

  if (!session) {
    if (isAdminRoute || isUserRoute) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (isAuthRoute) {
    const redirectToParam = request.nextUrl.searchParams.get("redirectTo");
    if (redirectToParam && redirectToParam.startsWith("/") && !redirectToParam.startsWith("//")) {
      return NextResponse.redirect(new URL(redirectToParam, request.url));
    }
    const referer = request.headers.get("referer");
    if (referer) {
      const refererUrl = new URL(referer);
      if (refererUrl.origin === request.nextUrl.origin && !refererUrl.pathname.startsWith("/login") && !refererUrl.pathname.startsWith("/signup") && !refererUrl.pathname.startsWith("/verify-email")) {
        return NextResponse.redirect(refererUrl);
      }
    }
    return NextResponse.redirect(getRedirectUrl((session.user as { role?: string }).role));
  }

  const role = (session.user as { role?: string }).role;

  if (isAdminRoute && role !== "admin") {
    return NextResponse.redirect(getRedirectUrl(role));
  }

  if (isUserRoute && role !== "user") {
    return NextResponse.redirect(getRedirectUrl(role));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/user/:path*", "/login", "/signup", "/verify-email"],
};

import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, hasLocale, locales, matchLocale } from "@/i18n/config";

const MEMBER_COOKIE = "lb_member"; // keep in sync with MEMBER_COOKIE in src/lib/members.ts

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin panel: not localized, and only for signed-in accounts with the admin role. This is an
  // optimistic check only; every admin page and Server Action verifies the role itself (src/lib/auth.ts).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!request.cookies.has(MEMBER_COOKIE)) {
      const url = new URL("/tr/account/login", request.url);
      url.searchParams.set("next", "/admin");
      return NextResponse.redirect(url);
    }
    return;
  }

  const hasPrefix = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasPrefix) return;

  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = hasLocale(cookie) ? cookie : matchLocale(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip API routes, uploaded media, Next internals and files with an extension (favicon, images...)
  matcher: ["/((?!api|media|_next|.*\\..*).*)"],
};

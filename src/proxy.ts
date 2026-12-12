import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, hasLocale, locales, matchLocale } from "@/i18n/config";

const ADMIN_COOKIE = "lb_admin"; // keep in sync with SESSION_COOKIE in src/lib/auth.ts

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin panel: not localized. Optimistic check only; every admin page and
  // Server Action still verifies the signed session itself (src/lib/auth.ts).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname !== "/admin/login" && !request.cookies.has(ADMIN_COOKIE)) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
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

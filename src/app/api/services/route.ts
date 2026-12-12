import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

/** GET /api/services?lang=tr|en — the service catalogue as JSON. */
export async function GET(request: NextRequest) {
  const param = request.nextUrl.searchParams.get("lang");
  const lang = hasLocale(param) ? param : defaultLocale;
  const dict = await getDictionary(lang);
  return NextResponse.json(
    { lang, services: dict.services.items },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}

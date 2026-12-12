import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getActiveServices } from "@/lib/services";

/** GET /api/services?lang=tr|en — active services from the database, as JSON. */
export async function GET(request: NextRequest) {
  const param = request.nextUrl.searchParams.get("lang");
  const lang = hasLocale(param) ? param : defaultLocale;
  try {
    const services = await getActiveServices(lang);
    return NextResponse.json({ lang, services });
  } catch (err) {
    console.error("[api/services]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}

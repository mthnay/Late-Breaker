import { connection } from "next/server";
import { hasLocale } from "@/i18n/config";
import { getRiderDetail } from "@/lib/riders";
import { MOTO_ENABLED } from "@/lib/features";

/** GET /api/riders/<slug>?lang=tr — one rider's bio, milestones and seasons for the riders page popup. */
export async function GET(req: Request, ctx: RouteContext<"/api/riders/[slug]">) {
  await connection();
  const { slug } = await ctx.params;
  const langParam = new URL(req.url).searchParams.get("lang");
  const lang = hasLocale(langParam) ? langParam : "tr";
  if (!MOTO_ENABLED || !/^[a-z0-9-]{1,90}$/.test(slug)) return Response.json({ error: "not found" }, { status: 404 });
  try {
    const rider = await getRiderDetail(slug, lang);
    if (!rider) return Response.json({ error: "not found" }, { status: 404, headers: { "cache-control": "no-store" } });
    return Response.json(rider, { headers: { "cache-control": "public, max-age=300, stale-while-revalidate=3600" } });
  } catch (err) {
    console.error("[riders] detail failed", err);
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}

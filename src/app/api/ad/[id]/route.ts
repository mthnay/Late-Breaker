import { connection } from "next/server";
import { adTarget, recordAdEvent } from "@/lib/ads";
import { rateLimit } from "@/lib/rate-limit";
import { isBot } from "@/lib/stats";

/**
 * GET  /api/ad/<id> — a click on an ad: counted, then sent on to the advertiser's address.
 * POST /api/ad/<id> — the ad was seen (half of it on screen for a second); counted.
 * Only daily totals per ad are stored; the IP is used for the in-memory rate limit only.
 */
const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
const NO_STORE = { "cache-control": "no-store" };

export async function GET(req: Request, ctx: RouteContext<"/api/ad/[id]">) {
  await connection();
  const id = Number((await ctx.params).id);
  const url = await adTarget(id);
  if (!url) return Response.redirect(new URL("/", req.url), 302);
  if (!isBot(req.headers.get("user-agent") ?? "") && rateLimit(`adclick:${ipOf(req)}:${id}`, 5).ok) {
    try {
      await recordAdEvent(id, "click");
    } catch (err) {
      console.error("[ads] click not recorded", err);
    }
  }
  return new Response(null, { status: 302, headers: { location: url, ...NO_STORE, "x-robots-tag": "noindex" } });
}

export async function POST(req: Request, ctx: RouteContext<"/api/ad/[id]">) {
  await connection();
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0 || isBot(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  if (!rateLimit(`adview:${ipOf(req)}`, 120).ok) return new Response(null, { status: 204 });
  try {
    await recordAdEvent(id, "view");
  } catch (err) {
    console.error("[ads] view not recorded", err);
  }
  return new Response(null, { status: 204, headers: NO_STORE });
}

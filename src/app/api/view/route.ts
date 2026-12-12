import { rateLimit } from "@/lib/rate-limit";
import { cleanPath, deviceOf, isBot, recordView, sourceOf } from "@/lib/stats";

/**
 * POST /api/view — counts one page view for the cookie-free statistics.
 * Body: { p: path, r: referrer (first page of a visit only), e: is the first page of a visit }.
 * The IP is used only for the in-memory rate limit and never stored.
 */
export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return new Response(null, { status: 204 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
  if (!rateLimit(`view:${ip}`, 300).ok) return new Response(null, { status: 204 });

  let body: { p?: unknown; r?: unknown; e?: unknown };
  try {
    const text = await request.text();
    if (text.length > 2000) return new Response(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const path = typeof body.p === "string" ? cleanPath(body.p) : null;
  if (!path) return new Response(null, { status: 204 });
  const entry = body.e === true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const source = entry ? sourceOf(typeof body.r === "string" ? body.r : "", host.split(":")[0]) : null;

  try {
    // A visit that "starts" from our own site (e.g. a new tab) counts as a view, not a new visit.
    await recordView({ path, entry: entry && source !== null, source, device: deviceOf(ua) });
  } catch (err) {
    console.error("[stats] could not record", err);
  }
  return new Response(null, { status: 204 });
}

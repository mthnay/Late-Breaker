import { timingSafeEqual } from "node:crypto";
import { runScheduledJobs } from "@/lib/scheduler";

/**
 * POST /api/cron — runs the hourly jobs now. For hosts where the server sleeps between visits
 * (the in-process timer then does not fire): call it from an external cron or uptime service with
 * `Authorization: Bearer <CRON_SECRET>`. Disabled unless CRON_SECRET is set.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return Response.json({ error: "unauthorized" }, { status: 401, headers: { "cache-control": "no-store" } });
  const report = await runScheduledJobs();
  return Response.json({ ok: true, ...report }, { headers: { "cache-control": "no-store" } });
}

import { query } from "@/lib/db";

/** GET /api/health — liveness + database check for uptime monitors. */
export async function GET() {
  let db = "ok";
  try {
    await query("SELECT 1");
  } catch {
    db = "error";
  }
  return Response.json(
    { status: db === "ok" ? "ok" : "degraded", db, time: new Date().toISOString() },
    { status: db === "ok" ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}

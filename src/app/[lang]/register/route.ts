import { connection } from "next/server";
import { hasLocale } from "@/i18n/config";
import { query } from "@/lib/db";

/**
 * GET /tr/register — the header's "Register" button. Goes to the registration form of the next
 * event that takes registrations (one with free places first), or to the contact form when none does.
 * Decided per request, so the link is right the moment registration opens or closes.
 */
export async function GET(req: Request, ctx: RouteContext<"/[lang]/register">) {
  await connection();
  const { lang } = await ctx.params;
  if (!hasLocale(lang)) return new Response("Not found", { status: 404 });

  let target = `/${lang}/contact`;
  try {
    const { rows } = await query<{ slug: string }>(
      `SELECT e.slug FROM events e
        WHERE e.is_active AND e.reg_open AND e.starts_at > now() AND (e.reg_deadline IS NULL OR e.reg_deadline >= now())
        ORDER BY (e.reg_capacity IS NOT NULL AND e.reg_capacity <= (SELECT count(*) FROM registrations r
                    WHERE r.event_id = e.id AND r.status IN ('pending', 'paid'))),
                 e.starts_at
        LIMIT 1`,
    );
    if (rows[0]) target = `/${lang}/calendar/${rows[0].slug}#register`;
  } catch (err) {
    console.error("[register] lookup failed", (err as Error).message);
  }
  return new Response(null, { status: 307, headers: { location: new URL(target, req.url).toString(), "cache-control": "no-store" } });
}

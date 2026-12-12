import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { eventEnd, getEvents } from "@/lib/events";
import { buildCalendar, eventToVevents, icsResponse } from "@/lib/ics";
import { site } from "@/lib/site";

/** Subscribable season feed (webcal): upcoming events plus the last 90 days. */
export async function GET(_req: Request, ctx: RouteContext<"/[lang]/calendar/feed.ics">) {
  const { lang } = await ctx.params;
  if (!hasLocale(lang)) return new Response("Not found", { status: 404 });
  const [dict, { all }] = await Promise.all([getDictionary(lang), getEvents(lang)]);
  const since = Date.now() - 90 * 86400_000;
  const vevents = all.filter((e) => eventEnd(e) >= since).flatMap((e) => eventToVevents(e, site.url, lang, dict.weekend));
  return icsResponse(buildCalendar(`${site.name} · ${dict.calendar.title}`, vevents), "late-breaker.ics");
}

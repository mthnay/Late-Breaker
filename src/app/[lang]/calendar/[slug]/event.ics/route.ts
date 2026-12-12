import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getEvent } from "@/lib/events";
import { buildCalendar, eventToVevents, icsResponse } from "@/lib/ics";
import { site } from "@/lib/site";

/** "Add to calendar" download for one event (with its sessions). */
export async function GET(_req: Request, ctx: RouteContext<"/[lang]/calendar/[slug]/event.ics">) {
  const { lang, slug } = await ctx.params;
  if (!hasLocale(lang)) return new Response("Not found", { status: 404 });
  const [dict, event] = await Promise.all([getDictionary(lang), getEvent(lang, slug)]);
  if (!event) return new Response("Not found", { status: 404 });
  return icsResponse(buildCalendar(event.title, eventToVevents(event, site.url, lang, dict.weekend)), `${slug}.ics`);
}

import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getEvents } from "@/lib/events";
import { getLiveSeries } from "@/lib/live";
import { load } from "@/lib/load";
import { nextRace } from "./live";
import { NextBarView, type NextBarData } from "./next-bar-client";
import { flag } from "./race";

/**
 * What the bottom bar shows, in order of preference: the next Formula 1 Grand Prix with its sessions,
 * else the site's own next event, else (between seasons) the new world champion. Nothing if none apply.
 */
async function nextBarData(lang: Locale, dict: Dictionary): Promise<NextBarData | null> {
  const t = dict.live;
  const b = dict.nextBar;
  const { data, now } = await getLiveSeries("f1");
  const race = data ? nextRace(data, now) : null;
  if (race) {
    return {
      href: `/${lang}/f1/weekend`,
      badge: flag(race.country) || "🏁",
      kicker: `${b.nextGp} · ${t.round} ${race.round}`,
      title: race.name,
      sessions: race.sessions.map((s) => ({ label: t.sessions[s.key], start: s.start, end: s.end })),
      more: b.weekend,
    };
  }

  const { upcoming } = await load("next-bar-event", () => getEvents(lang), { all: [], now: 0, upcoming: [], past: [] });
  const event = upcoming[0];
  if (event) {
    const start = new Date(event.starts_at);
    const end = event.ends_at ? new Date(event.ends_at) : new Date(start.getTime() + 2 * 3_600_000);
    return {
      href: `/${lang}/calendar/${event.slug}`,
      badge: flag(event.country) || "🏁",
      kicker: dict.countdown.title,
      title: event.title,
      sessions: [{ label: b.eventLabel, start: start.toISOString(), end: end.toISOString() }],
      more: b.event,
    };
  }

  const champ = data?.drivers[0];
  if (data && champ) {
    return {
      href: `/${lang}/f1`,
      badge: "🏆",
      kicker: `${data.standingsSeason} · ${t.champion}`,
      title: `${champ.name} ${flag(champ.country)}`,
      sessions: [],
      note: t.nextSeasonTba,
      more: t.allData,
    };
  }
  return null;
}

export async function NextBar({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const data = await nextBarData(lang, dict);
  if (!data) return null;
  return <NextBarView data={data} lang={lang} labels={dict.nextBar} />;
}

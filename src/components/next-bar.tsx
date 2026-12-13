import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getEvents } from "@/lib/events";
import { getLiveSeries } from "@/lib/live";
import { faceOf, getDriverFaces, type DriverFaces } from "@/lib/driver-faces";
import { teamColorByName } from "@/lib/f1-teams";
import type { LiveStanding } from "@/lib/live";
import { load } from "@/lib/load";
import { nextRace } from "./live";
import { NextBarView, type NextBarData, type NextBarRow } from "./next-bar-client";
import { flag } from "./race";

/**
 * What the bottom bar shows, in order of preference: the next Formula 1 Grand Prix with its sessions,
 * else the site's own next event, else (between seasons) the new world champion. Nothing if none apply.
 */
/** Three-letter tag like on a timing screen: surname for drivers ("Antonelli" → ANT), name for teams. */
const code = (name: string) => (name.trim().split(/\s+/).at(-1) ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
const teamCode = (name: string) => name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();

function rows(list: LiveStanding[], driver: boolean, faces?: DriverFaces): NextBarRow[] {
  return list.slice(0, 22).map((r) => ({
    pos: r.pos,
    name: r.name,
    team: driver ? r.team : "",
    points: r.points,
    wins: r.wins,
    color: teamColorByName(driver ? r.team : r.name),
    code: driver ? code(r.name) : teamCode(r.name),
    flag: driver ? flag(r.country) : "",
    photo: driver ? faceOf(faces, r.name) : undefined,
  }));
}

async function nextBarData(lang: Locale, dict: Dictionary): Promise<NextBarData | null> {
  const t = dict.live;
  const b = dict.nextBar;
  const { data, now } = await getLiveSeries("f1");
  const race = data ? nextRace(data, now) : null;
  const faces = data ? await getDriverFaces() : {};
  const standings = {
    season: data?.standingsSeason ?? null,
    drivers: data ? rows(data.drivers, true, faces) : [],
    teams: data ? rows(data.teams, false) : [],
  };
  if (race) {
    return {
      href: `/${lang}/f1/weekend`,
      badge: flag(race.country) || "🏁",
      kicker: `${b.nextGp} · ${t.round} ${race.round}`,
      title: race.name,
      place: [race.circuit, race.place].filter(Boolean).join(", "),
      sessions: race.sessions.map((s) => ({ label: t.sessions[s.key], start: s.start, end: s.end })),
      more: b.weekend,
      ...standings,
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
      place: [event.venue, event.city].filter(Boolean).join(", "),
      sessions: [{ label: b.eventLabel, start: start.toISOString(), end: end.toISOString() }],
      more: b.event,
      ...standings,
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
      ...standings,
    };
  }
  return null;
}

export async function NextBar({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const data = await nextBarData(lang, dict);
  if (!data) return null;
  return <NextBarView data={data} lang={lang} labels={{ ...dict.nextBar, drivers: dict.live.drivers, teams: dict.live.constructors, pos: dict.live.pos, wins: dict.live.wins, points: dict.live.points, team: dict.live.team, faces: dict.f1.facesCredit, all: dict.live.allData }} countdown={dict.countdown} />;
}

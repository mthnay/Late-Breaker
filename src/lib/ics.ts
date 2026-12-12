import type { PublicEvent, PublicSession, SessionKind } from "./events";

/** iCalendar (RFC 5545) output for "add to calendar" downloads and the subscribable season feed. */

type Labels = { sessionKinds: Record<SessionKind, string> };

const stamp = (d: Date | string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines longer than 75 octets are folded (continuation lines start with a space). */
function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join("\r\n ");
}

export const sessionName = (s: Pick<PublicSession, "kind" | "label">, labels: Labels) => s.label || labels.sessionKinds[s.kind];

/** Default length when nothing says when it ends. */
const DEFAULT_MS = 2 * 3600_000;

function vevent(uid: string, start: Date | string, end: Date | string | null, summary: string, location: string, description: string, url: string) {
  const endAt = end ? new Date(end) : new Date(new Date(start).getTime() + DEFAULT_MS);
  return [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(endAt)}`,
    `SUMMARY:${escape(summary)}`,
    ...(location ? [`LOCATION:${escape(location)}`] : []),
    ...(description ? [`DESCRIPTION:${escape(description)}`] : []),
    `URL:${url}`,
    "END:VEVENT",
  ];
}

/** One VEVENT per session when the weekend has a timetable, otherwise one for the whole event. */
export function eventToVevents(e: PublicEvent, siteUrl: string, lang: string, labels: Labels) {
  const host = new URL(siteUrl).hostname;
  const url = `${siteUrl}/${lang}/calendar/${e.slug}`;
  const location = [e.venue, e.city, e.country].filter(Boolean).join(", ");
  const description = [e.summary, url].filter(Boolean).join("\n\n");
  if (e.sessions.length === 0) {
    return vevent(`event-${e.id}@${host}`, e.starts_at, e.ends_at, e.title, location, description, url);
  }
  return e.sessions.flatMap((s) =>
    vevent(`session-${s.id}@${host}`, s.starts_at, s.ends_at, `${e.title} · ${sessionName(s, labels)}`, location, description, url),
  );
}

export function buildCalendar(name: string, vevents: string[]) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Late Breaker//Calendar//TR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(name)}`,
    "X-WR-TIMEZONE:Europe/Istanbul",
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
    ...vevents,
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export const icsResponse = (body: string, filename: string) =>
  new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "public, max-age=900",
    },
  });

/** Google Calendar "create event" link for the whole event. */
export function googleCalendarUrl(e: PublicEvent, siteUrl: string, lang: string) {
  const start = e.sessions[0]?.starts_at ?? e.starts_at;
  const lastSession = e.sessions.at(-1);
  const end = e.ends_at ?? lastSession?.ends_at ?? lastSession?.starts_at ?? null;
  const endAt = end && new Date(end) > new Date(start) ? end : new Date(new Date(start).getTime() + DEFAULT_MS);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(start)}/${stamp(endAt)}`,
    details: [e.summary, `${siteUrl}/${lang}/calendar/${e.slug}`].filter(Boolean).join("\n\n"),
    location: [e.venue, e.city].filter(Boolean).join(", "),
    ctz: "Europe/Istanbul",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

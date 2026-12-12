/** Date helpers. All event times are entered and shown in Turkey time (UTC+3, no DST since 2016). */

export const TIME_ZONE = "Europe/Istanbul";
const OFFSET = "+03:00";

/** "2026-05-03T14:30" (from <input type="datetime-local">, Istanbul time) → Date. */
export function fromLocalInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00${OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → "2026-05-03T14:30" in Istanbul time, for datetime-local inputs. */
export function toLocalInput(d: Date | string | null | undefined): string {
  if (!d) return "";
  const shifted = new Date(new Date(d).getTime() + 3 * 3600_000);
  return shifted.toISOString().slice(0, 16);
}

const intlLocale = (locale: string) => (locale === "tr" ? "tr-TR" : "en-GB");

export function formatDay(d: Date | string, locale: string, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE, ...opts }).format(new Date(d));
}

export function formatTime(d: Date | string, locale: string) {
  return new Intl.DateTimeFormat(intlLocale(locale), { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(new Date(d));
}

/** Parts for the big date badges: { day: "03", month: "MAY" }. */
export function dateBadge(d: Date | string, locale: string) {
  const date = new Date(d);
  const day = new Intl.DateTimeFormat(intlLocale(locale), { day: "2-digit", timeZone: TIME_ZONE }).format(date);
  const month = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", timeZone: TIME_ZONE })
    .format(date)
    .replace(".", "")
    .toLocaleUpperCase(intlLocale(locale));
  return { day, month };
}

/** "3–5 Mayıs 2026" style range (falls back to a single day). */
export function formatRange(start: Date | string, end: Date | string | null, locale: string) {
  if (!end) return formatDay(start, locale);
  const a = new Date(start);
  const b = new Date(end);
  const same = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en", { ...o, timeZone: TIME_ZONE }).format(a) === new Intl.DateTimeFormat("en", { ...o, timeZone: TIME_ZONE }).format(b);
  if (same({ year: "numeric", month: "numeric", day: "numeric" })) return formatDay(a, locale);
  try {
    return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE }).formatRange(a, b);
  } catch {
    return `${formatDay(a, locale)} – ${formatDay(b, locale)}`;
  }
}

/** Season year of a date, in Istanbul time. */
export const seasonOf = (d: Date | string) =>
  Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: TIME_ZONE }).format(new Date(d)));

/** True if the date is still ahead of the current moment (request time on the server). */
export const isFuture = (d: Date | string | number) => new Date(d).getTime() >= Date.now();

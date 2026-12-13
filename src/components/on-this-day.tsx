import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { nationalityCode } from "@/lib/f1-teams";
import { cachedAllBirthdays, cachedAllWins, onThisDay } from "@/lib/live/f1-history";
import { load, requestNow } from "@/lib/load";
import { fill } from "./f1";
import { flag } from "./race";

/** "On this day in F1": past races on today's date (or the next date with one) and drivers born today. */
export async function OnThisDayBox({ lang, dict, limit = 6 }: { lang: Locale; dict: Dictionary; limit?: number }) {
  const t = dict.onThisDay;
  const now = await requestNow();
  const [wins, birthdays] = await Promise.all([load("f1:history:wins", cachedAllWins, []), load("f1:history:birthdays", cachedAllBirthdays, [])]);
  if (!wins.length) return null;
  const year = new Date(now).getUTCFullYear();
  const d = onThisDay(wins, birthdays, now, year);
  const [m, day] = d.day.split("-").map(Number);
  const dateLabel = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, m - 1, day)));
  return (
    <section aria-labelledby="on-this-day" className="relative overflow-hidden border border-white/[0.08] bg-carbon-900/60">
      <div className="grid gap-px bg-white/[0.06] lg:grid-cols-[18rem_1fr]">
        <div className="relative bg-carbon-950 p-6 sm:p-8">
          <p className="eyebrow">{d.isToday ? t.title : t.soon}</p>
          <h2 id="on-this-day" className="display mt-3 text-5xl leading-none sm:text-6xl">
            {dateLabel}
          </h2>
          <span className="display pointer-events-none absolute right-3 bottom-0 text-8xl text-white/[0.04] select-none" aria-hidden>
            {String(m).padStart(2, "0")}/{String(day).padStart(2, "0")}
          </span>
        </div>
        <div className="bg-carbon-950 p-6 sm:p-8">
          <ol className="space-y-4">
            {d.wins.slice(0, limit).map((w) => (
              <li key={`${w.season}-${w.name}`} className="grid grid-cols-[4rem_1fr] gap-4" data-reveal>
                <span className="display text-3xl leading-none text-brand-500">{w.season}</span>
                <span>
                  <span lang="en" className="block font-semibold">
                    <Link href={`/${lang}/f1/circuits/${w.circuitId}`} className="hover:underline">
                      {w.name}
                    </Link>
                  </span>
                  <span className="block text-sm text-white/60">
                    <Link href={`/${lang}/f1/drivers/${w.driverId}`} className="hover:text-white hover:underline">
                      {fill(t.won, { driver: w.driver, team: w.team })}
                    </Link>
                    <span className="text-white/35"> · {fill(t.yearsAgo, { n: year - w.season })}</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
          {d.wins.length > limit && <p className="mt-3 text-sm text-white/40">{fill(t.more, { n: d.wins.length - limit })}</p>}
          {d.birthdays.length > 0 && (
            <div className="mt-6 border-t border-white/[0.07] pt-5">
              <p className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">{t.birthdays}</p>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {d.birthdays.slice(0, 8).map((b) => (
                  <li key={b.id}>
                    <Link href={`/${lang}/f1/drivers/${b.id}`} className="font-semibold hover:underline">
                      <span aria-hidden>{flag(nationalityCode(b.nationality))}</span> {b.name}
                    </Link>{" "}
                    <span className="text-white/45">({fill(t.born, { year: b.dob.slice(0, 4) })})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

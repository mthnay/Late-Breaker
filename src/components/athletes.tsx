import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { PublicAthlete } from "@/lib/athletes";
import { iconPath } from "@/lib/icons";
import type { LiveStandingMatch } from "@/lib/live";
import { formatDay } from "@/lib/time";
import { Arrow } from "./icons";
import { flag } from "./race";

/** A followed athlete (not a team member): text only, with the source the facts were checked against. */
export function AthleteCard({ athlete: a, lang, dict, index, standing }: { athlete: PublicAthlete; lang: Locale; dict: Dictionary; index: number; standing: LiveStandingMatch | null }) {
  const t = dict.athletes;
  const [first, ...rest] = a.name.split(" ");
  let host = "";
  try {
    host = a.source_url ? new URL(a.source_url).hostname.replace(/^www\./, "") : "";
  } catch {}
  return (
    <li id={a.slug} data-reveal style={{ "--delay": `${index * 70}ms` } as React.CSSProperties} className="group card-race flex scroll-mt-32 flex-col p-6 hover:ring-brand-600/50">
      {a.number !== null && (
        <span className="display text-outline absolute -top-3 -right-1 text-8xl leading-none transition duration-500 group-hover:text-brand-600/30" aria-hidden>
          {a.number}
        </span>
      )}
      <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-brand-500 uppercase">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d={iconPath(a.discipline === "moto" ? "moto" : "car")} />
        </svg>
        {dict.disciplines[a.discipline]} {flag(a.nationality)}
      </p>
      <h3 className="display relative mt-2 text-3xl">
        <span className="block text-xl text-white/60">{first}</span>
        {rest.join(" ")}
      </h3>
      <dl className="relative mt-5 space-y-2 text-sm">
        {a.series && (
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-white/40">{t.series}</dt>
            <dd className="font-semibold">{a.series}</dd>
          </div>
        )}
        {a.team_name && (
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-white/40">{t.team}</dt>
            <dd>{a.team_name}</dd>
          </div>
        )}
      </dl>
      {standing && (
        <Link
          href={`/${lang}/f1${standing.id === "motogp" ? "?s=motogp" : ""}`}
          className="relative mt-5 flex items-center gap-3 bg-white/[0.04] px-3 py-2.5 ring-1 ring-white/10 transition hover:ring-brand-600/60"
        >
          <span className="relative flex size-2 shrink-0" aria-hidden>
            <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/70" />
            <span className="relative size-2 rounded-full bg-brand-500" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold tracking-[0.18em] text-white/45 uppercase">
              {dict.live.athleteLive} · {standing.series} {standing.season}
            </span>
            <span className="font-display text-lg font-bold italic">
              P{standing.pos}
              <span className="text-white/40">/{standing.total}</span>
              <span className="ml-3 text-white/75 tabular-nums">
                {standing.points} {dict.live.points.toLowerCase()}
              </span>
            </span>
          </span>
          <Arrow className="size-4 text-white/40" />
        </Link>
      )}
      {a.note && <p className="relative mt-4 text-white/65">{a.note}</p>}
      {(host || a.checked_on) && (
        <p className="relative mt-auto flex flex-wrap gap-x-3 gap-y-1 border-t border-white/[0.07] pt-4 text-xs text-white/40">
          {host && (
            <Link href={a.source_url} target="_blank" rel="noopener noreferrer nofollow" className="underline-offset-4 hover:text-white hover:underline">
              {t.source}: {host} <Arrow dir="external" className="size-[0.9em]" />
            </Link>
          )}
          {a.checked_on && (
            <span>
              {t.checked}: {formatDay(`${a.checked_on}T12:00:00Z`, lang)}
            </span>
          )}
        </p>
      )}
    </li>
  );
}

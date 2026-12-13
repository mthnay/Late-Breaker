import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ageAt, nationalityCode, teamColor } from "@/lib/f1-teams";
import type { F1DriverNote } from "@/lib/f1-notes";
import type { Headline } from "@/lib/live";
import type {
  F1Career,
  F1DriverProfile,
  F1GridDriver,
  F1RaceRef,
} from "@/lib/live/f1-drivers";
import { parseVideo } from "@/lib/video";
import { EmptyState, Paragraphs, flag } from "./race";
import { Arrow } from "./icons";
import { Headlines } from "./live";
import { WinkLink } from "./corner";
import { TeamPickerButton } from "./team-picker";
import { VideoFacade } from "./weekend-client";

/* Server components for the F1 section: sub-navigation, the drivers grid and a driver's profile. */

type T = Dictionary["f1"];

/** "{n} wins" + { n: 3 } → "3 wins". */
export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;
const teamVar = (id: string) => ({ "--team": teamColor(id) }) as CSSProperties;

export function countryName(code: string, lang: Locale) {
  if (!code) return "";
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/* ---------- Sub-navigation ---------- */

export type F1Tab =
  | "overview"
  | "weekend"
  | "drivers"
  | "circuits"
  | "videos"
  | "gossip";

export function F1Nav({
  lang,
  dict,
  active,
}: {
  lang: Locale;
  dict: Dictionary;
  active: F1Tab;
}) {
  const tabs: [F1Tab, string, string][] = [
    ["overview", dict.f1.overview, `/${lang}/f1`],
    ["weekend", dict.f1.weekend, `/${lang}/f1/weekend`],
    ["drivers", dict.f1.drivers, `/${lang}/f1/drivers`],
    ["circuits", dict.f1.circuits, `/${lang}/f1/circuits`],
    ["videos", dict.videos.title, `/${lang}/f1/videos`],
  ];
  return (
    <div className="container-page pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Formula 1" className="flex flex-wrap gap-2">
          {tabs.map(([key, label, href]) => (
            <Link
              key={key}
              href={href}
              aria-current={active === key ? "page" : undefined}
              className="border border-white/10 px-4 py-2 text-xs font-bold tracking-[0.16em] text-white/60 uppercase transition hover:border-white/30 hover:text-white aria-[current=page]:border-brand-600 aria-[current=page]:bg-brand-600 aria-[current=page]:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <WinkLink
            href={`/${lang}/f1/gossip`}
            label={dict.gossip.label}
            className={`border px-3 py-1.5 transition ${active === "gossip" ? "border-amber-400/60 text-amber-300" : "border-white/10 text-white/50 hover:border-amber-400/50 hover:text-amber-300"}`}
          />
          <TeamPickerButton className="inline-flex items-center gap-2 border border-white/10 px-4 py-2 text-xs font-bold tracking-[0.16em] text-white/60 uppercase transition hover:border-white/30 hover:text-white">
            {dict.teamPicker.button}
          </TeamPickerButton>
        </div>
      </div>
    </div>
  );
}

/* ---------- Drivers grid ---------- */

export function DriverGrid({
  drivers,
  lang,
  dict,
  now,
}: {
  drivers: F1GridDriver[];
  lang: Locale;
  dict: Dictionary;
  now: number;
}) {
  const t = dict.f1;
  return (
    <ul className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {drivers.map((d, i) => {
        const cc = nationalityCode(d.nationality);
        const age = ageAt(d.dob, now);
        return (
          <li
            key={d.id}
            data-reveal
            style={{ ...delay((i % 8) * 40), ...teamVar(d.teamId) }}
            className="group relative isolate overflow-hidden bg-carbon-950"
          >
            <span
              className="absolute inset-x-0 top-0 h-1 bg-(--team)"
              aria-hidden
            />
            <span
              className="absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background:
                  "radial-gradient(120% 80% at 100% 0%, color-mix(in oklab, var(--team) 26%, transparent), transparent 70%)",
              }}
              aria-hidden
            />
            <span
              className="pointer-events-none absolute -right-2 -bottom-6 -z-10 font-display text-[7.5rem] leading-none font-black text-transparent italic opacity-40 transition-transform duration-500 group-hover:-translate-x-2 [-webkit-text-stroke:1.5px_var(--team)]"
              aria-hidden
            >
              {d.number ?? ""}
            </span>
            <Link
              href={`/${lang}/f1/drivers/${d.id}`}
              className="block p-6 pt-7"
            >
              <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">
                <span>{d.pos !== null ? `P${d.pos}` : "–"}</span>
                <span>
                  {d.points} {t.points}
                </span>
              </div>
              <p className="mt-6 text-sm text-white/60">{d.givenName}</p>
              <p
                lang="en"
                className="display text-3xl leading-none group-hover:text-(--team)"
              >
                {d.familyName}
              </p>
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/55">
                {cc && (
                  <span title={countryName(cc, lang)}>
                    <span aria-hidden>{flag(cc)}</span> {cc}
                  </span>
                )}
                {age !== null && <span>{fill(t.ageValue, { n: age })}</span>}
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-white/80">
                <span className="size-2.5 -skew-x-12 bg-(--team)" aria-hidden />
                {d.teamName}
              </p>
              <span className="sr-only">{t.profile}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Driver profile ---------- */

const raceLabel = (r: F1RaceRef) => r.name;

/** The headline line: an editor's text, else titles, else wins, else the best result. */
export function achievementOf(c: F1Career, t: T, override: string) {
  if (override) return override;
  if (c.titles.length)
    return fill(t.champion, { n: c.titles.length, years: c.titles.join(", ") });
  if (c.wins > 1 && c.firstWin)
    return `${fill(t.winsTotal, { n: c.wins })} · ${fill(t.firstWin, { season: c.firstWin.season, race: raceLabel(c.firstWin) })}`;
  if (c.firstWin)
    return fill(t.firstWin, {
      season: c.firstWin.season,
      race: raceLabel(c.firstWin),
    });
  if (c.bestFinish)
    return fill(t.bestFinish, {
      pos: c.bestFinish.pos,
      season: c.bestFinish.first.season,
      race: raceLabel(c.bestFinish.first),
    });
  return t.noFinish;
}

export function DriverHero({
  profile,
  note,
  lang,
  dict,
  now,
}: {
  profile: F1DriverProfile;
  note: F1DriverNote | null;
  lang: Locale;
  dict: Dictionary;
  now: number;
}) {
  const t = dict.f1;
  const { driver: d, career } = profile;
  const cc = nationalityCode(d.nationality);
  const age = ageAt(d.dob, now);
  const stint = career.stints.at(-1);
  const withTeam =
    stint && stint.id === d.teamId ? profile.season - stint.from + 1 : null;
  return (
    <section
      style={teamVar(d.teamId)}
      className="relative isolate overflow-hidden border-b border-white/[0.06] bg-carbon-950 pt-36 pb-14 sm:pt-44"
    >
      <div className="carbon absolute inset-0 -z-10 opacity-60" aria-hidden />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(70% 90% at 85% 10%, color-mix(in oklab, var(--team) 35%, transparent), transparent 70%)",
        }}
        aria-hidden
      />
      <span
        className="pointer-events-none absolute right-[-2vw] bottom-[-6vw] -z-10 font-display text-[38vw] leading-none font-black text-transparent italic opacity-30 [-webkit-text-stroke:2px_var(--team)] sm:text-[24vw]"
        aria-hidden
      >
        {d.number ?? ""}
      </span>
      <div className="container-page grid items-end gap-10 lg:grid-cols-[1fr_auto]">
        <div>
          <p lang="en" className="eyebrow animate-rise">
            {d.code && <span className="mr-3 text-(--team)">{d.code}</span>}
            {d.number !== null && `#${d.number}`}
          </p>
          <h1 className="mt-4 animate-rise [animation-delay:80ms]">
            <span className="block text-2xl font-semibold text-white/70 sm:text-3xl">
              {d.givenName}
            </span>
            <span
              lang="en"
              className="display block text-6xl sm:text-8xl lg:text-9xl"
            >
              {d.familyName}
            </span>
          </h1>
          <dl className="mt-8 flex animate-rise flex-wrap gap-x-10 gap-y-4 text-sm [animation-delay:160ms]">
            <Fact label={t.team}>
              <span className="flex items-center gap-2">
                <span className="size-3 -skew-x-12 bg-(--team)" aria-hidden />
                {d.teamName || "–"}
              </span>
            </Fact>
            {cc && (
              <Fact label={t.country}>
                <span aria-hidden>{flag(cc)}</span> {countryName(cc, lang)}
              </Fact>
            )}
            {age !== null && <Fact label={t.age}>{age}</Fact>}
            {d.pos !== null && (
              <Fact label={`${profile.season} ${t.seasonPos}`}>
                P{d.pos} · {d.points} {t.points}
              </Fact>
            )}
          </dl>
          {withTeam !== null && (
            <p className="mt-6 inline-flex animate-rise items-center gap-2 border border-(--team)/50 bg-(--team)/10 px-3 py-1.5 text-xs font-bold tracking-[0.14em] uppercase [animation-delay:240ms]">
              {withTeam <= 1 ? t.newArrival : fill(t.withTeam, { n: withTeam })}
            </p>
          )}
        </div>
        {note?.photo && (
          <figure className="relative w-56 animate-rise justify-self-start overflow-hidden ring-1 ring-white/10 [animation-delay:200ms] sm:w-64 lg:justify-self-end">
            {/* eslint-disable-next-line @next/next/no-img-element -- responsive media route with its own srcset */}
            <img
              src={note.photo.src}
              srcSet={note.photo.srcSet}
              sizes="256px"
              alt={d.name}
              className="aspect-[4/5] w-full object-cover"
            />
            {note.photo.credit && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1 text-[10px] text-white/70">
                {t.photoCredit}: {note.photo.credit}
              </figcaption>
            )}
          </figure>
        )}
      </div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-base font-semibold text-white">{children}</dd>
    </div>
  );
}

export function CareerStats({
  career,
  dict,
}: {
  career: F1Career;
  dict: Dictionary;
}) {
  const t = dict.f1;
  const tiles: [string, number][] = [
    [t.starts, career.starts],
    [t.wins, career.wins],
    [t.podiums, career.podiums],
    [t.poles, career.poles],
    [t.titles, career.titles.length],
  ];
  return (
    <dl className="grid grid-cols-2 gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-5">
      {tiles.map(([label, value], i) => (
        <div
          key={label}
          data-reveal
          style={delay(i * 60)}
          className="bg-carbon-950 p-5"
        >
          <dt className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">
            {label}
          </dt>
          <dd className="display mt-2 text-5xl text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Highlight({
  text,
  debut,
  dict,
}: {
  text: string;
  debut: F1RaceRef | null;
  dict: Dictionary;
}) {
  const t = dict.f1;
  return (
    <div
      data-reveal
      className="relative overflow-hidden border-l-4 border-(--team) bg-white/[0.03] p-6 sm:p-8"
    >
      <p className="eyebrow">{t.highlight}</p>
      <p className="mt-3 text-2xl leading-snug font-semibold text-white sm:text-3xl">
        {text}
      </p>
      {debut && (
        <p className="mt-4 text-sm text-white/50">
          {fill(t.debut, { season: debut.season, race: debut.name })}
        </p>
      )}
    </div>
  );
}

export function TeamTimeline({
  career,
  dict,
}: {
  career: F1Career;
  dict: Dictionary;
}) {
  const stints = career.stints;
  if (!stints.length) return null;
  const first = stints[0].from;
  const last = Math.max(...stints.map((s) => s.to));
  const span = last - first + 1;
  return (
    <div>
      <ol className="space-y-3">
        {stints.map((s, i) => (
          <li
            key={`${s.id}-${s.from}`}
            data-reveal
            style={{ ...delay(i * 60), ...teamVar(s.id) }}
            className="grid grid-cols-[7rem_1fr] items-center gap-4 sm:grid-cols-[10rem_1fr]"
          >
            <span className="truncate text-sm font-semibold text-white/85">
              {s.name}
            </span>
            <div className="relative h-8 bg-white/[0.04]">
              <span
                className="absolute inset-y-0 flex -skew-x-12 items-center bg-(--team) px-2 text-xs font-bold whitespace-nowrap text-black/80"
                style={{
                  left: `${((s.from - first) / span) * 100}%`,
                  width: `max(3.5rem, ${((s.to - s.from + 1) / span) * 100}%)`,
                }}
              >
                <span className="skew-x-12">
                  {s.from === s.to
                    ? s.from
                    : `${s.from}–${String(s.to).slice(2)}`}
                </span>
              </span>
            </div>
          </li>
        ))}
      </ol>
      <p
        className="mt-3 flex justify-between pl-[8rem] text-[11px] text-white/35 sm:pl-[11rem]"
        aria-hidden
      >
        <span>{first}</span>
        <span>{last}</span>
      </p>
      <span className="sr-only">{dict.f1.teams}</span>
    </div>
  );
}

const th =
  "px-3 py-2 text-left text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase";
const td = "px-3 py-2.5";

export function JuniorTable({
  note,
  dict,
}: {
  note: F1DriverNote | null;
  dict: Dictionary;
}) {
  const t = dict.f1;
  if (!note?.junior.length) return <EmptyState>{t.juniorEmpty}</EmptyState>;
  return (
    <div className="overflow-x-auto ring-1 ring-white/[0.07]">
      <table className="w-full text-sm">
        <thead className="bg-white/[0.03]">
          <tr>
            <th className={th}>{t.year}</th>
            <th className={th}>{t.series}</th>
            <th className={th}>{t.team}</th>
            <th className={th}>{t.result}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">
          {note.junior.map((r, i) => (
            <tr key={i}>
              <td className={`${td} tabular-nums text-white/60`}>{r.year}</td>
              <td className={`${td} font-semibold`}>{r.series}</td>
              <td className={`${td} text-white/70`}>{r.team}</td>
              <td className={`${td} text-white/70`}>{r.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SeasonTable({
  career,
  dict,
}: {
  career: F1Career;
  dict: Dictionary;
}) {
  const t = dict.f1;
  const rows = [...career.seasons].reverse();
  return (
    <div className="max-h-[28rem] overflow-auto ring-1 ring-white/[0.07]">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-carbon-900">
          <tr>
            <th className={th}>{t.season}</th>
            <th className={th}>{t.team}</th>
            <th className={`${th} text-right`}>{t.seasonPos}</th>
            <th className={`${th} text-right`}>{t.wins}</th>
            <th className={`${th} text-right`}>{t.points}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">
          {rows.map((s) => (
            <tr
              key={s.season}
              className={s.pos === 1 ? "bg-amber-400/[0.06]" : undefined}
            >
              <td className={`${td} tabular-nums text-white/60`}>{s.season}</td>
              <td className={td}>
                <span className="flex flex-wrap gap-x-3">
                  {s.teams.map((x) => (
                    <span
                      key={x.id}
                      style={teamVar(x.id)}
                      className="flex items-center gap-1.5"
                    >
                      <span
                        className="size-2 -skew-x-12 bg-(--team)"
                        aria-hidden
                      />
                      {x.name}
                    </span>
                  ))}
                </span>
              </td>
              <td className={`${td} text-right font-semibold tabular-nums`}>
                {s.pos !== null ? `P${s.pos}` : "–"}
              </td>
              <td className={`${td} text-right tabular-nums`}>{s.wins}</td>
              <td className={`${td} text-right tabular-nums`}>{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RecentResults({
  career,
  lang,
  dict,
}: {
  career: F1Career;
  lang: Locale;
  dict: Dictionary;
}) {
  const t = dict.f1;
  const day = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <ul className="divide-y divide-white/[0.06] ring-1 ring-white/[0.07]">
      {career.recent.map((r) => (
        <li
          key={`${r.season}-${r.round}`}
          className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 px-4 py-3"
        >
          <span
            className={`display text-3xl ${r.pos === 1 ? "text-amber-300" : r.pos !== null && r.pos <= 3 ? "text-white" : "text-white/60"}`}
          >
            {r.pos !== null ? `P${r.pos}` : r.posText}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{r.name}</span>
            <span className="block text-xs text-white/45">
              {day.format(new Date(`${r.date}T12:00:00Z`))} · {t.grid}{" "}
              {r.grid || "PL"}
              {r.pos === null && ` · ${r.status}`}
            </span>
          </span>
          <span className="text-right text-sm tabular-nums text-white/70">
            {r.points > 0 ? `+${r.points}` : "0"}{" "}
            <span className="text-white/40">{t.points}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DriverNews({
  note,
  headlines,
  lang,
  dict,
  name,
}: {
  note: F1DriverNote | null;
  headlines: Headline[];
  lang: Locale;
  dict: Dictionary;
  name: string;
}) {
  const t = dict.f1;
  const video = note?.video ? parseVideo(note.video) : null;
  const day = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <div className="space-y-10">
      {(note?.news || note?.press) && (
        <div className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] md:grid-cols-2">
          {note?.news && (
            <LinkCard
              label={t.importantNews}
              title={note.news.title}
              url={note.news.url}
            />
          )}
          {note?.press && (
            <LinkCard
              label={t.press}
              title={note.press.title}
              url={note.press.url}
              meta={
                note.press.date
                  ? day.format(new Date(`${note.press.date}T12:00:00Z`))
                  : undefined
              }
            />
          )}
        </div>
      )}
      {video && (
        <div className="max-w-3xl">
          <p className="eyebrow mb-4">{t.video}</p>
          <VideoFacade
            embed={video.embed}
            thumb={video.thumb}
            title={name}
            playLabel={dict.news.play}
          />
        </div>
      )}
      <div>
        <p className="eyebrow mb-4">{t.headlines}</p>
        {headlines.length ? (
          <Headlines items={headlines} lang={lang} dict={dict} />
        ) : (
          <EmptyState>{t.noHeadlines}</EmptyState>
        )}
      </div>
    </div>
  );
}

function LinkCard({
  label,
  title,
  url,
  meta,
}: {
  label: string;
  title: string;
  url: string;
  meta?: string;
}) {
  return (
    <div className="group relative bg-carbon-950 p-6 transition-colors hover:bg-carbon-900">
      <p className="text-[11px] font-bold tracking-[0.16em] text-(--team) uppercase">
        {label}
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="mt-2 block text-lg leading-snug font-semibold after:absolute after:inset-0 group-hover:text-white"
      >
        {title}
        <Arrow dir="external" className="ml-1 size-[0.8em] text-white/35" />
      </a>
      {meta && <p className="mt-2 text-xs text-white/45">{meta}</p>}
    </div>
  );
}

export function About({ note }: { note: F1DriverNote | null }) {
  if (!note?.bio) return null;
  return <Paragraphs text={note.bio} className="max-w-3xl" />;
}

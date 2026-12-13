import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ageAt, nationalityCode, teamColor } from "@/lib/f1-teams";
import type { F1DriverNote } from "@/lib/f1-notes";
import { load } from "@/lib/load";
import { cachedF1SeasonResults, type F1GridDriver, type F1ResultRow } from "@/lib/live/f1-drivers";
import { Arrow } from "./icons";
import { flag } from "./race";
import { countryName, fill } from "./f1";

/*
 * The drivers page as a poster and a reel: a big title with a collage of the grid, then one scene per
 * driver on a team-coloured stage (huge surname letters, white arcs, speed streaks) where the photo
 * slides in and sharpens as you scroll, with the driver's text and this season's races beside it.
 * Photos are only the ones the editors uploaded (with a credit); everyone else gets a helmet silhouette.
 * The motion is pure CSS (scroll-driven animations on each `.reel-scene`'s view timeline, see globals.css): no JavaScript.
 */

export type ReelDriver = { driver: F1GridDriver; note: F1DriverNote | null };

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const shortRace = (name: string) => name.replace(/\s+Grand Prix$/i, "").replace(/^Grand Prix (of )?/i, "");

export function DriverReel({ list, season, lang, dict, now, nav }: { list: ReelDriver[]; season: number; lang: Locale; dict: Dictionary; now: number; nav: ReactNode }) {
  return (
    <>
      <ReelPoster list={list} season={season} dict={dict} />
      {nav}
      <JumpStrip list={list} dict={dict} />
      <div>
        {list.map((x, i) => (
          <Scene key={x.driver.id} item={x} index={i} season={season} lang={lang} dict={dict} now={now} />
        ))}
      </div>
    </>
  );
}

/* ---------- Poster ---------- */

// Where each collage tile sits (percent of the collage box), its tilt and how far it drifts while scrolling.
const SPOTS = [
  { l: 30, t: 6, w: 38, r: -4, kx: -30, ky: -70, z: 6 },
  { l: 4, t: 22, w: 32, r: -9, kx: -70, ky: -30, z: 5 },
  { l: 62, t: 18, w: 34, r: 7, kx: 60, ky: -50, z: 5 },
  { l: 16, t: 50, w: 30, r: 5, kx: -50, ky: 40, z: 4 },
  { l: 50, t: 52, w: 30, r: -6, kx: 50, ky: 50, z: 4 },
  { l: 0, t: 62, w: 24, r: -12, kx: -90, ky: 70, z: 3 },
  { l: 76, t: 60, w: 24, r: 11, kx: 90, ky: 60, z: 3 },
  { l: 40, t: 74, w: 22, r: 3, kx: 0, ky: 90, z: 2 },
];

function ReelPoster({ list, season, dict }: { list: ReelDriver[]; season: number; dict: Dictionary }) {
  const t = dict.f1;
  // Photographed drivers first, then championship order.
  const picks = [...list.filter((x) => x.note?.photo), ...list.filter((x) => !x.note?.photo)].slice(0, SPOTS.length);
  return (
    <section className="reel-scene relative isolate overflow-hidden border-b border-white/[0.06] bg-carbon-950 pt-32 pb-16 sm:pt-40 lg:pb-24">
      <div className="carbon absolute inset-0 -z-10 opacity-50" aria-hidden />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_80%_30%,color-mix(in_oklab,var(--color-brand-600)_30%,transparent),transparent_70%)]" aria-hidden />
      <div className="container-page grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="reel-title">
          <p className="eyebrow animate-rise">
            Formula 1 · {fill(t.reelEyebrow, { season })}
          </p>
          <h1 className="mt-5 animate-rise [animation-delay:80ms]">
            {t.reelTitle.map((line, i) => (
              <span key={i} className={`display block text-[clamp(3.4rem,11vw,8.5rem)] leading-[0.86] ${i === 1 ? "text-brand-500" : ""}`}>
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-md animate-rise text-lg text-white/65 [animation-delay:160ms]">{t.driversSubtitle}</p>
          <p className="mt-6 inline-flex animate-rise items-center gap-3 text-xs font-bold tracking-[0.2em] text-white/50 uppercase [animation-delay:240ms]">
            <span className="flex h-8 w-5 justify-center rounded-full border border-white/30 pt-1.5" aria-hidden>
              <span className="h-2 w-0.5 animate-bounce rounded-full bg-white/70" />
            </span>
            {t.reelScroll}
          </p>
        </div>
        <div className="relative mx-auto aspect-[1/1] w-full max-w-[560px]" aria-hidden>
          {picks.map((x, i) => {
            const s = SPOTS[i];
            const d = x.driver;
            return (
              <div
                key={d.id}
                className="reel-tile absolute"
                style={vars({ left: `${s.l}%`, top: `${s.t}%`, width: `${s.w}%`, zIndex: s.z, "--kx": s.kx, "--ky": s.ky })}
              >
                <div
                  className="animate-rise relative aspect-[4/5] overflow-hidden shadow-2xl shadow-black/60 ring-1 ring-white/15"
                  style={vars({ rotate: `${s.r}deg`, background: teamColor(d.teamId), animationDelay: `${200 + i * 70}ms` })}
                >
                  <Portrait item={x} sizes="220px" />
                  <span lang="en" className="absolute bottom-1.5 left-2 font-display text-sm font-black tracking-wider text-white italic drop-shadow">
                    {d.code || d.familyName.slice(0, 3).toUpperCase()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Quick links to each scene: the reel is long. */
function JumpStrip({ list, dict }: { list: ReelDriver[]; dict: Dictionary }) {
  return (
    <nav aria-label={dict.f1.reelJump} className="sticky top-[calc(var(--header-offset)+3rem)] z-20 border-b border-white/[0.06] bg-carbon-950/95 transition-[top] duration-500">
      <div className="container-page flex gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none]">
        {list.map(({ driver: d }) => (
          <a
            key={d.id}
            href={`#driver-${d.id}`}
            lang="en"
            style={vars({ "--team": teamColor(d.teamId) })}
            className="shrink-0 border-b-2 border-(--team) bg-white/[0.04] px-2.5 py-1 font-display text-sm font-bold tracking-wider text-white/70 italic transition hover:bg-(--team) hover:text-carbon-950"
          >
            {d.code || d.familyName}
          </a>
        ))}
      </div>
    </nav>
  );
}

/* ---------- One driver ---------- */

function Scene({ item, index, season, lang, dict, now }: { item: ReelDriver; index: number; season: number; lang: Locale; dict: Dictionary; now: number }) {
  const t = dict.f1;
  const { driver: d, note } = item;
  const flip = index % 2 === 1;
  const cc = nationalityCode(d.nationality);
  const age = ageAt(d.dob, now);
  const bio =
    note?.bio.split(/\n\s*\n/)[0] ||
    (d.pos !== null ? fill(t.reelAutoBio, { team: d.teamName || "F1", season, pos: d.pos, points: d.points }) : fill(t.reelAutoBioNew, { team: d.teamName || "F1", season }));
  const stats: [string, string | number][] = [
    [t.seasonPos, d.pos !== null ? `P${d.pos}` : "–"],
    [t.points, d.points],
    [t.wins, d.wins],
    [t.number, d.number !== null ? `#${d.number}` : "–"],
  ];

  return (
    <section
      id={`driver-${d.id}`}
     
      aria-labelledby={`driver-${d.id}-name`}
      data-flip={flip ? "" : undefined}
      style={vars({ "--team": teamColor(d.teamId) })}
      className="reel-scene relative isolate flex min-h-[100svh] scroll-mt-28 items-center overflow-hidden border-b border-white/[0.06] py-16 sm:py-20"
    >
      <div
        className="absolute inset-0 -z-10"
        style={{ background: `radial-gradient(55% 70% at ${flip ? "70%" : "30%"} 50%, color-mix(in oklab, var(--team) 16%, transparent), transparent 70%)` }}
        aria-hidden
      />
      <div className={`container-page grid items-center gap-10 lg:gap-16 ${flip ? "lg:grid-cols-[1fr_1.15fr]" : "lg:grid-cols-[1.15fr_1fr]"}`}>
        <Stage item={item} dict={dict} flip={flip} />

        <div className={flip ? "lg:order-first" : ""}>
          <p data-reveal className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold tracking-[0.2em] text-white/50 uppercase">
            <span className="font-display text-base text-(--team) italic">{String(index + 1).padStart(2, "0")}</span>
            <span className="h-px w-8 bg-(--team)" aria-hidden />
            <span className="flex items-center gap-2 text-white/80">
              <span className="size-2.5 -skew-x-12 bg-(--team)" aria-hidden />
              {d.teamName || "–"}
            </span>
            {cc && (
              <span>
                <span aria-hidden>{flag(cc)}</span> {countryName(cc, lang)}
              </span>
            )}
            {age !== null && <span>{fill(t.ageValue, { n: age })}</span>}
          </p>
          <h2 id={`driver-${d.id}-name`} data-reveal style={vars({ "--delay": "60ms" })} className="mt-4">
            <span className="block text-xl font-semibold text-white/65 sm:text-2xl">{d.givenName}</span>
            <span lang="en" className="display block text-5xl leading-[0.9] sm:text-7xl">
              {d.familyName}
            </span>
          </h2>

          <p data-reveal style={vars({ "--delay": "120ms" })} className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            {bio}
          </p>
          {note?.highlight && (
            <p data-reveal style={vars({ "--delay": "150ms" })} className="mt-4 max-w-xl border-l-2 border-(--team) pl-4 text-sm font-semibold text-white/85">
              {note.highlight}
            </p>
          )}

          <dl data-reveal style={vars({ "--delay": "180ms" })} className="mt-7 grid max-w-xl grid-cols-2 gap-px sm:grid-cols-4 bg-white/[0.08] ring-1 ring-white/[0.08]">
            {stats.map(([label, value]) => (
              <div key={label} className="bg-carbon-950 px-3 py-3 sm:px-4">
                <dt className="truncate text-[10px] font-bold tracking-[0.14em] text-white/45 uppercase">{label}</dt>
                <dd className="display mt-1 text-2xl sm:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>

          <div data-reveal style={vars({ "--delay": "240ms" })} className="mt-7 max-w-xl">
            {/* The season's races stream in after the scene: the page never waits on them. */}
            <Suspense fallback={<RacesSkeleton title={fill(t.reelRaces, { season })} />}>
              <SeasonRaces id={d.id} season={season} dict={dict} />
            </Suspense>
          </div>

          <div data-reveal style={vars({ "--delay": "300ms" })} className="mt-7">
            <Link
              href={`/${lang}/f1/drivers/${d.id}`}
              className="group/link inline-flex items-center gap-3 border border-(--team) px-5 py-3 text-xs font-bold tracking-[0.18em] uppercase transition hover:bg-(--team) hover:text-carbon-950"
            >
              {t.profile}
              <span className="sr-only">: {d.name}</span>
              <Arrow className="size-4 transition group-hover/link:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const noResults: Record<string, F1ResultRow[]> = {};

async function SeasonRaces({ id, season, dict }: { id: string; season: number; dict: Dictionary }) {
  const t = dict.f1;
  const races = (await load("f1:season-results", cachedF1SeasonResults, noResults))[id] ?? [];
  const podiums = races.filter((r) => r.pos !== null && r.pos <= 3).length;
  const classified = races.filter((r) => r.pos !== null).map((r) => r.pos!);
  const best = classified.length ? Math.min(...classified) : null;
  const recent = races.slice(-6).reverse();
  return (
    <>
      <p className="flex items-baseline justify-between gap-3 text-[11px] font-bold tracking-[0.18em] text-white/45 uppercase">
        <span>{fill(t.reelRaces, { season })}</span>
        {races.length > 0 && (
          <span className="tracking-normal normal-case">
            {fill(t.reelRaceCount, { n: races.length })} · {podiums} {t.podiums.toLowerCase()}
            {best !== null && ` · ${fill(t.reelBest, { pos: best })}`}
          </span>
        )}
      </p>
      {recent.length ? (
        <ol className="mt-3 divide-y divide-white/[0.06] border-y border-white/[0.06]">
          {recent.map((r) => (
            <li key={r.round} className="flex items-center gap-3 py-2 text-sm">
              <span className="w-7 shrink-0 text-xs text-white/35 tabular-nums">R{r.round}</span>
              <span lang="en" className="min-w-0 flex-1 truncate text-white/80">
                {shortRace(r.name)}
              </span>
              {r.points > 0 && <span className="text-xs text-white/40 tabular-nums">+{r.points}</span>}
              <ResultChip row={r} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-white/45">{t.reelNoRaces}</p>
      )}
    </>
  );
}

function RacesSkeleton({ title }: { title: string }) {
  return (
    <>
      <p className="text-[11px] font-bold tracking-[0.18em] text-white/45 uppercase">{title}</p>
      <div className="mt-3 space-y-px" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-9 animate-pulse bg-white/[0.04]" />
        ))}
      </div>
    </>
  );
}

function ResultChip({ row }: { row: F1ResultRow }) {
  const p = row.pos;
  const cls =
    p === null
      ? "bg-white/[0.06] text-white/45"
      : p === 1
        ? "bg-(--team) text-carbon-950"
        : p <= 3
          ? "bg-white text-carbon-950"
          : p <= 10
            ? "bg-white/15 text-white"
            : "bg-white/[0.06] text-white/60";
  return (
    <span title={row.status} className={`w-12 shrink-0 py-0.5 text-center font-display text-sm font-bold italic tabular-nums ${cls}`}>
      {p === null ? "DNF" : `P${p}`}
    </span>
  );
}

/** The coloured stage: letters, arcs and streaks behind, the photo (or silhouette) in front. */
function Stage({ item, dict, flip }: { item: ReelDriver; dict: Dictionary; flip: boolean }) {
  const { driver: d, note } = item;
  const word = d.familyName.toUpperCase();
  return (
    <figure className="relative">
      <div className="relative isolate aspect-[4/5] overflow-hidden bg-(--team) shadow-2xl shadow-black/50 sm:aspect-[5/4] lg:aspect-[4/5] xl:aspect-[5/4]">
        {/* depth: a darker floor and a soft light behind the driver */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_45%,color-mix(in_oklab,var(--team)_55%,black)_100%)]" aria-hidden />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_55%_at_50%_45%,rgb(255_255_255/0.28),transparent_70%)]" aria-hidden />

        {/* huge surname, darker than the stage, drifting sideways */}
        <span
          lang="en"
          className="reel-letters pointer-events-none absolute top-[8%] left-1/2 -z-10 -ml-[60%] w-[120%] text-center font-display text-[clamp(6rem,26vw,17rem)] leading-[0.8] font-black whitespace-nowrap text-[color-mix(in_oklab,var(--team)_72%,black)] italic select-none"
          aria-hidden
        >
          {word}
        </span>

        {/* white arcs (the curved shapes of the poster) */}
        <svg viewBox="0 0 400 400" className={`reel-arc absolute -top-[18%] -z-10 w-[75%] ${flip ? "-left-[22%]" : "-right-[22%]"}`} aria-hidden>
          <path d="M40 360 A 320 320 0 0 1 360 40 L 400 40 L 400 400 L 40 400 Z" fill="rgb(255 255 255 / 0.92)" />
        </svg>
        <svg viewBox="0 0 400 400" className={`reel-arc absolute -bottom-[30%] -z-10 w-[60%] ${flip ? "-right-[12%]" : "-left-[12%]"}`} aria-hidden>
          <circle cx="200" cy="200" r="150" fill="none" stroke="rgb(255 255 255 / 0.85)" strokeWidth="34" />
        </svg>

        {/* speed streaks */}
        <div className="reel-streak pointer-events-none absolute inset-x-[-20%] top-[58%] -z-10 space-y-3" aria-hidden>
          <span className="block h-1.5 w-[55%] -skew-x-[30deg] bg-white/70" />
          <span className="ml-[18%] block h-1 w-[40%] -skew-x-[30deg] bg-white/50" />
          <span className="ml-[6%] block h-0.5 w-[30%] -skew-x-[30deg] bg-white/40" />
        </div>

        <div className="reel-photo absolute inset-x-0 bottom-0 top-[6%]">
          <Portrait item={item} sizes="(min-width: 1024px) 45vw, 92vw" large />
        </div>

        {/* number tag */}
        <span className="reel-tag absolute bottom-0 left-0 flex items-center gap-2 bg-carbon-950 px-4 py-2 font-display font-black italic" aria-hidden>
          {d.number !== null && <span className="text-3xl text-(--team)">{d.number}</span>}
          <span lang="en" className="text-lg tracking-wider">{d.code}</span>
        </span>
      </div>
      {note?.photo?.credit && (
        <figcaption className="mt-2 text-[11px] text-white/40">
          {dict.f1.photoCredit}:{" "}
          {note.photo.href ? (
            <a href={note.photo.href} target="_blank" rel="noopener noreferrer" className="underline decoration-white/20 underline-offset-2 hover:text-white/70">
              {note.photo.credit}
            </a>
          ) : (
            note.photo.credit
          )}
        </figcaption>
      )}
    </figure>
  );
}

/** The editors' photo (animated GIF / WebP keep moving), or an animated helmet-and-shoulders figure in the team's colours. */
function Portrait({ item, sizes, large }: { item: ReelDriver; sizes: string; large?: boolean }) {
  const { driver: d, note } = item;
  if (note?.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- responsive media route with its own srcset
      <img
        src={note.photo.src}
        srcSet={note.photo.srcSet}
        sizes={sizes}
        alt={large ? d.name : ""}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover object-top"
      />
    );
  }
  const ink = "color-mix(in oklab, var(--team, #e10600) 28%, black)";
  const rim = "color-mix(in oklab, var(--team, #e10600) 55%, white)";
  // Clip id for the visor reflection; a driver can be on the page as a thumbnail and on the stage.
  const visor = `visor-${d.id}-${large ? "l" : "s"}`;
  // Each driver moves on a slightly different beat, so a row of helmets does not bob in step.
  const beat = vars({ "--helmet-delay": `${-((d.number ?? d.id.length) % 7) * 0.45}s` });
  return (
    <svg viewBox="0 0 200 220" preserveAspectRatio="xMidYMax meet" className="helmet absolute inset-x-0 bottom-0 mx-auto h-[94%] w-full" style={beat} aria-hidden>
      <defs>
        <clipPath id={visor}>
          <path d="M44 84 C 66 72, 140 70, 162 84 L 160 108 C 132 100, 74 100, 44 110 Z" />
        </clipPath>
      </defs>
      {/* race suit: shoulders, collar and a stripe down the chest (they rise and fall with each breath) */}
      <g className="helmet-breath">
        <path d="M8 220 C 12 176, 44 156, 78 150 L 122 150 C 156 156, 188 176, 192 220 Z" fill={ink} />
        <path d="M8 220 C 12 176, 44 156, 78 150" fill="none" stroke={rim} strokeOpacity="0.45" strokeWidth="2" />
        <path d="M92 152 L 108 152 L 104 220 L 96 220 Z" fill={rim} opacity="0.18" />
        {/* HANS collar behind the neck */}
        <path d="M58 158 C 64 138, 136 138, 142 158 C 128 166, 72 166, 58 158 Z" fill="black" opacity="0.55" />
      </g>
      {/* the head: tilts and looks around a little */}
      <g className="helmet-head">
        {/* helmet shell with a forward chin bar */}
        <path
          d="M100 22 C 148 22, 166 58, 164 96 C 163 118, 154 136, 136 146 C 124 152, 110 154, 98 154 L 74 154 C 52 152, 38 136, 36 114 C 33 80, 46 22, 100 22 Z"
          fill={ink}
        />
        <path d="M100 22 C 148 22, 166 58, 164 96" fill="none" stroke={rim} strokeOpacity="0.5" strokeWidth="2.5" />
        {/* air intake on top */}
        <path d="M86 22 C 92 14, 108 14, 114 22 Z" fill={ink} />
        {/* visor: dark tinted glass, a fixed sheen and a light that sweeps across it */}
        <path d="M44 84 C 66 72, 140 70, 162 84 L 160 108 C 132 100, 74 100, 44 110 Z" fill="black" opacity="0.6" />
        <path d="M60 82 C 84 76, 120 75, 146 80 L 144 86 C 118 81, 86 82, 62 88 Z" fill="white" opacity="0.22" />
        <g clipPath={`url(#${visor})`}>
          <rect className="helmet-glint" x="20" y="60" width="26" height="70" fill="white" opacity="0" transform="skewX(-24)" />
        </g>
        {/* livery stripe, glowing in the team colour */}
        <path className="helmet-stripe" d="M40 120 C 80 112, 130 112, 160 122 L 156 130 C 128 122, 82 122, 42 130 Z" fill={rim} opacity="0.25" />
        {d.number !== null && (
          <text x="100" y="62" textAnchor="middle" fontSize="28" fontWeight="900" fontStyle="italic" fill="white" opacity="0.4" fontFamily="var(--font-display, sans-serif)">
            {d.number}
          </text>
        )}
      </g>
    </svg>
  );
}

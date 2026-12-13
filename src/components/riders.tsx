"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { RiderCard, RiderDetail } from "@/lib/riders";
import { seasonsByYear, type RiderMilestone } from "@/lib/riders-format";
import { CountUp } from "./motion";

type T = Dictionary["riders"];

const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Page body: Türkiye + world sections, series filter, popup ---------- */

type Filter = "all" | "MotoGP" | "Moto2" | "other";

export function RidersBrowser({ riders, lang, t }: { riders: RiderCard[]; lang: Locale; t: T }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<RiderCard | null>(null);

  const turkey = riders.filter((r) => r.nationality === "TR");
  const world = riders.filter((r) => r.nationality !== "TR");
  const hasOther = world.some((r) => r.series !== "MotoGP" && r.series !== "Moto2");
  const shown = world.filter((r) =>
    filter === "all" ? true : filter === "other" ? r.series !== "MotoGP" && r.series !== "Moto2" : r.series === filter,
  );

  // Deep link: /riders#toprak-razgatlioglu opens that rider.
  useEffect(() => {
    const slug = decodeURIComponent(location.hash.slice(1));
    const hit = slug && riders.find((r) => r.slug === slug);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the URL hash once after hydration
    if (hit) setOpen(hit);
  }, [riders]);

  const show = useCallback((r: RiderCard) => {
    setOpen(r);
    history.replaceState(null, "", `#${r.slug}`);
  }, []);
  const hide = useCallback(() => {
    setOpen(null);
    history.replaceState(null, "", location.pathname + location.search);
  }, []);

  const filters: [Filter, string][] = [
    ["all", t.all],
    ["MotoGP", "MotoGP"],
    ["Moto2", "Moto2"],
    ...(hasOther ? ([["other", t.other]] as [Filter, string][]) : []),
  ];

  return (
    <>
      {turkey.length > 0 && (
        <section aria-labelledby="riders-tr" className="container-page pt-16 sm:pt-20">
          <SectionTitle id="riders-tr" title={`${flag("TR")} ${t.turkey}`} count={turkey.length} />
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {turkey.map((r, i) => (
              <Card key={r.slug} rider={r} index={i} t={t} onOpen={show} featured />
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="riders-world" className="container-page py-16 sm:py-20">
        <SectionTitle id="riders-world" title={t.world} count={world.length} />
        <div role="group" aria-label={t.filter} className="mt-6 flex flex-wrap gap-2" data-reveal>
          {filters.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className="-skew-x-12 bg-white/[0.06] px-4 py-2 font-display text-sm font-bold tracking-[0.14em] text-white/60 uppercase italic ring-1 ring-white/10 transition hover:text-white aria-pressed:bg-brand-600 aria-pressed:text-snow aria-pressed:ring-brand-600"
            >
              <span className="inline-block skew-x-12">{label}</span>
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="mt-10 text-white/50">{t.noneHere}</p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {shown.map((r, i) => (
              <Card key={r.slug} rider={r} index={i} t={t} onOpen={show} />
            ))}
          </ul>
        )}
      </section>
      <RiderDialog rider={open} lang={lang} t={t} onClose={hide} />
    </>
  );
}

function SectionTitle({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <h2 className="flex items-center gap-4" data-reveal>
      <span id={id} className="display text-5xl">
        {title}
      </span>
      <span className="h-px flex-1 bg-gradient-to-r from-brand-600 to-transparent" />
      <span className="font-display text-xl font-bold text-white/40 italic">{String(count).padStart(2, "0")}</span>
    </h2>
  );
}

/* ---------- Card ---------- */

const teamTint = (color: string) => (color ? `color-mix(in oklab, ${color} 75%, transparent)` : "color-mix(in oklab, var(--color-brand-600) 70%, transparent)");

/** Photo the admin uploaded, or a number/team-colour plate when there is none. */
function Portrait({ rider: r, t, sizes, large = false }: { rider: RiderCard; t: T; sizes: string; large?: boolean }) {
  return (
    <div className="force-dark absolute inset-0 overflow-hidden bg-carbon-900" style={{ backgroundImage: `linear-gradient(155deg, ${teamTint(r.teamColor)}, transparent 72%)` }}>
      {r.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- responsive srcset from our own /media route
        <img
          src={r.photo.src}
          srcSet={r.photo.srcSet}
          sizes={sizes}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition duration-700 group-hover:scale-105"
        />
      ) : (
        <>
          <div className="carbon absolute inset-0 opacity-60" aria-hidden />
          <span
            className={`display text-outline absolute right-[-0.08em] bottom-[-0.12em] leading-none transition duration-700 group-hover:-translate-y-2 ${large ? "text-[12rem]" : "text-[8.5rem]"}`}
            aria-hidden
          >
            {r.number ?? ""}
          </span>
          <span className={`absolute top-1/2 left-1/2 -translate-1/2 opacity-90 ${large ? "text-7xl" : "text-5xl"}`} aria-hidden>
            {flag(r.nationality)}
          </span>
        </>
      )}
      {r.photo?.credit && (
        <span className="absolute right-1.5 bottom-1.5 z-10 max-w-[80%] truncate bg-black/55 px-1.5 py-0.5 text-[9px] text-white/80">
          {t.photoCredit}: {r.photo.credit}
        </span>
      )}
    </div>
  );
}

function Card({ rider: r, index, t, onOpen, featured = false }: { rider: RiderCard; index: number; t: T; onOpen: (r: RiderCard) => void; featured?: boolean }) {
  return (
    <li data-reveal style={delay(Math.min(index, 11) * 55)}>
      <button
        type="button"
        onClick={() => onOpen(r)}
        aria-haspopup="dialog"
        aria-label={`${r.name}, ${r.series} — ${t.open}`}
        className="group card-race block w-full text-left hover:ring-brand-600/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
      >
        <div className={`relative ${featured ? "aspect-[4/5]" : "aspect-[4/5]"}`}>
          <Portrait rider={r} t={t} sizes={featured ? "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"} />
          <div className="force-dark pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
          <span className="force-dark absolute top-3 left-3 -skew-x-12 bg-black/60 px-2 py-0.5 font-display text-[11px] font-bold tracking-[0.18em] text-white uppercase italic">
            <span className="inline-block skew-x-12">{r.series}</span>
          </span>
          {r.titles > 0 && (
            <span className="force-dark absolute top-3 right-3 flex items-center gap-1 bg-gold px-1.5 py-0.5 text-[11px] font-black text-black" title={t.titles}>
              <Crown className="size-3.5" /> {r.titles}
            </span>
          )}
          <div className="force-dark absolute inset-x-0 bottom-0 p-3 sm:p-4">
            <p className="flex items-center gap-2 text-xs text-white/75">
              <span aria-hidden>{flag(r.nationality)}</span>
              {r.number !== null && <span className="font-display font-bold italic">#{r.number}</span>}
            </p>
            <p className="display mt-1 text-white">
              <span className="block truncate text-sm text-white/70 sm:text-base">{r.firstName}</span>
              <span className={`block truncate ${featured ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`}>{r.lastName}</span>
            </p>
          </div>
          <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand-600 transition duration-500 group-hover:scale-x-100" aria-hidden />
        </div>
        <div className="flex items-center gap-3 px-3 py-3 text-xs sm:px-4">
          <span className="min-w-0 flex-1 truncate text-white/55">{r.team || "—"}</span>
          <span className="flex shrink-0 items-center gap-1 font-display text-sm font-bold italic" title={t.wins}>
            <span className="size-2 rotate-45 bg-chart-win" aria-hidden />
            {r.wins}
            <span className="sr-only"> {t.wins}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 font-display text-sm font-bold italic" title={t.podiums}>
            <span className="size-2 rotate-45 bg-chart-podium" aria-hidden />
            {r.podiums}
            <span className="sr-only"> {t.podiums}</span>
          </span>
        </div>
      </button>
    </li>
  );
}

function Crown({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z" />
    </svg>
  );
}

/* ---------- Popup ---------- */

type Loaded = { slug: string; data: RiderDetail | null; failed: boolean };

function RiderDialog({ rider, lang, t, onClose }: { rider: RiderCard | null; lang: Locale; t: T; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cache = useRef(new Map<string, RiderDetail>());
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // Keep the last rider on screen while the closing animation runs.
  const [shown, setShown] = useState<RiderCard | null>(rider);
  if (rider && rider !== shown) setShown(rider);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (rider && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!rider && d.open) d.close();
  }, [rider]);

  useEffect(() => {
    if (!rider) return;
    const hit = cache.current.get(rider.slug);
    if (hit) {
      setLoaded({ slug: rider.slug, data: hit, failed: false });
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/riders/${encodeURIComponent(rider.slug)}?lang=${lang}`, { signal: ctrl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<RiderDetail>) : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        cache.current.set(rider.slug, data);
        setLoaded({ slug: rider.slug, data, failed: false });
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError") setLoaded({ slug: rider.slug, data: null, failed: true });
      });
    return () => ctrl.abort();
  }, [rider, lang]);

  const r = shown;
  const detail = r && loaded?.slug === r.slug ? loaded : null;

  return (
    <dialog
      ref={ref}
      aria-labelledby="rider-dialog-title"
      onClose={() => {
        document.documentElement.style.overflow = "";
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="rider-dialog m-auto h-[100dvh] max-h-[100dvh] w-full max-w-none overflow-y-auto overscroll-contain bg-carbon-800 p-0 text-white ring-1 ring-white/10 sm:h-auto sm:max-h-[92dvh] sm:w-[min(64rem,calc(100%-2rem))]"
    >
      {r && (
        <div key={r.slug}>
          <header className="relative isolate grid gap-6 overflow-hidden p-5 sm:grid-cols-[13rem_1fr] sm:p-8">
            <div className="carbon absolute inset-0 -z-10 opacity-60" aria-hidden />
            <div className="absolute inset-x-0 top-0 -z-10 h-full opacity-40" style={{ backgroundImage: `linear-gradient(120deg, ${teamTint(r.teamColor)}, transparent 55%)` }} aria-hidden />
            <div className="group relative mx-auto aspect-[4/5] w-40 overflow-hidden ring-1 ring-white/15 sm:w-full">
              <Portrait rider={r} t={t} sizes="13rem" large />
            </div>
            <div className="min-w-0">
              <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{r.series}</span>
                {r.number !== null && <span>#{r.number}</span>}
                <span aria-hidden>{flag(r.nationality)}</span>
              </p>
              <h2 id="rider-dialog-title" className="display mt-3 text-5xl sm:text-6xl">
                <span className="block text-2xl text-white/60 sm:text-3xl">{r.firstName}</span>
                {r.lastName}
              </h2>
              <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                {r.team && (
                  <div className="flex gap-2">
                    <dt className="text-white/45">{t.team}</dt>
                    <dd className="font-semibold">{r.team}</dd>
                  </div>
                )}
                {detail?.data && (detail.data.birthDate || detail.data.birthPlace) && (
                  <div className="flex gap-2">
                    <dt className="text-white/45">{t.born}</dt>
                    <dd>
                      {[detail.data.birthDate && new Date(`${detail.data.birthDate}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }), detail.data.birthPlace, detail.data.countryName]
                        .filter(Boolean)
                        .join(" · ")}
                    </dd>
                  </div>
                )}
              </dl>
              <StatTiles rider={r} detail={detail?.data ?? null} t={t} />
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="absolute top-3 right-3 grid size-11 place-items-center bg-white/[0.06] text-white/70 ring-1 ring-white/10 transition hover:bg-brand-600 hover:text-snow"
            >
              <span className="sr-only">{t.close}</span>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          <div className="space-y-12 border-t border-white/[0.07] p-5 sm:p-8">
            {!detail ? (
              <div className="space-y-4" aria-busy="true">
                <p className="text-white/50">{t.loading}</p>
                <div className="h-24 animate-pulse bg-white/[0.05]" />
                <div className="h-64 animate-pulse bg-white/[0.05]" />
              </div>
            ) : detail.failed || !detail.data ? (
              <p className="text-white/60">{t.failed}</p>
            ) : (
              <>
                <section aria-labelledby="rider-bio">
                  <h3 id="rider-bio" className="font-display text-sm font-bold tracking-[0.2em] text-brand-500 uppercase">
                    {t.bio}
                  </h3>
                  <div className="mt-3 max-w-3xl space-y-3 text-lg leading-8 text-white/80">
                    {detail.data.bio.split(/\n\s*\n/).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  {detail.data.autoBio && <p className="mt-2 text-xs text-white/40">{t.autoBio}</p>}
                </section>
                <CareerTrack milestones={detail.data.milestones} t={t} />
                <SeasonChart detail={detail.data} t={t} />
                <p className="border-t border-white/[0.07] pt-4 text-xs text-white/40">{r.source === "motogp" ? t.source : t.manualSource}</p>
              </>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

function StatTiles({ rider, detail, t }: { rider: RiderCard; detail: RiderDetail | null; t: T }) {
  const tiles = [
    { key: "starts", label: t.starts, value: detail?.totals.starts ?? null },
    { key: "wins", label: t.wins, value: detail?.totals.wins ?? rider.wins, swatch: "bg-chart-win" },
    { key: "podiums", label: t.podiums, value: detail?.totals.podiums ?? rider.podiums, swatch: "bg-chart-podium" },
    { key: "poles", label: t.poles, value: detail?.totals.poles ?? null },
    { key: "titles", label: t.titles, value: detail?.totals.titles ?? rider.titles, gold: true },
  ].filter((x) => !(x.key === "starts" || x.key === "poles" || x.key === "titles") || (x.value ?? 0) > 0);
  return (
    <dl className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5">
      {tiles.map((x, i) => (
        <div key={x.key} className="animate-rise bg-white/[0.05] px-3 py-3 ring-1 ring-white/[0.07]" style={{ animationDelay: `${120 + i * 70}ms` }}>
          <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-white/50 uppercase">
            {x.swatch && <span className={`size-2 rotate-45 ${x.swatch}`} aria-hidden />}
            {x.gold && <Crown className="size-3 text-gold" />}
            {x.label}
          </dt>
          <dd className="display mt-1 text-3xl">{x.value === null ? "–" : <CountUp value={x.value} duration={1200} />}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Career track: milestones placed around a drawn circuit ---------- */

const TRACK =
  "M120 300 L430 300 C505 300 548 268 548 220 C548 172 510 150 468 160 L392 178 C350 188 326 166 336 134 L352 88 C364 54 340 36 304 36 L176 36 C124 36 100 68 116 110 L140 168 C152 200 130 222 98 216 C58 210 36 240 46 270 C54 292 80 300 120 300 Z";

const KIND_STYLE: Record<RiderMilestone["kind"], string> = {
  first_gp: "fill-white/80",
  first_pole: "fill-white/80",
  first_podium: "fill-chart-podium",
  first_win: "fill-chart-win",
  win: "fill-chart-win",
  last_win: "fill-chart-win",
  title: "fill-gold",
};

/** At most `max` milestones: when there are more, the least telling kinds go first (first poles, then latest wins, …). */
const DROP_ORDER: RiderMilestone["kind"][] = ["first_pole", "last_win", "first_podium", "first_gp", "win", "first_win", "title"];
function pickMilestones(all: RiderMilestone[], max: number) {
  let items = all;
  for (const kind of DROP_ORDER) {
    if (items.length <= max) break;
    const extra = items.length - max;
    let dropped = 0;
    items = items.filter((m) => !(m.kind === kind && dropped++ < extra));
  }
  return items.slice(-max);
}

function CareerTrack({ milestones, t }: { milestones: RiderMilestone[]; t: T }) {
  const pathRef = useRef<SVGPathElement>(null);
  const drawRef = useRef<SVGPathElement>(null);
  const bikeRef = useRef<SVGGElement>(null);
  const [points, setPoints] = useState<{ x: number; y: number; at: number }[]>([]);
  const [reached, setReached] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const items = useMemo(() => pickMilestones(milestones, 16), [milestones]);

  // Place the checkpoints evenly along the lap, then animate one lap that drops them in as the bike passes.
  useLayoutEffect(() => {
    const path = pathRef.current;
    const draw = drawRef.current;
    const bike = bikeRef.current;
    if (!path || !draw || !bike) return;
    const len = path.getTotalLength();
    const pts = items.map((_, i) => {
      const at = (i + 1) / (items.length + 1);
      const p = path.getPointAtLength(len * at);
      return { x: p.x, y: p.y, at };
    });
    setPoints(pts);
    draw.style.strokeDasharray = `${len}`;
    const place = (p: number) => {
      draw.style.strokeDashoffset = `${len * (1 - p)}`;
      const pt = path.getPointAtLength(len * p);
      bike.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
    };
    if (reducedMotion()) {
      place(1);
      setReached(items.length);
      return;
    }
    let raf = 0;
    let count = 0;
    const start = performance.now() + 250;
    const dur = 2600;
    const tick = (now: number) => {
      const lin = Math.min(1, Math.max(0, (now - start) / dur));
      const p = lin < 0.5 ? 2 * lin * lin : 1 - Math.pow(-2 * lin + 2, 2) / 2;
      place(p);
      const n = pts.filter((x) => x.at <= p).length;
      if (n !== count) {
        count = n;
        setReached(n);
      }
      if (lin < 1) raf = requestAnimationFrame(tick);
    };
    place(0);
    setReached(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per rider (the component is keyed by rider)
  }, []);

  return (
    <section aria-labelledby="rider-track">
      <h3 id="rider-track" className="font-display text-sm font-bold tracking-[0.2em] text-brand-500 uppercase">
        {t.trackTitle}
      </h3>
      <p className="mt-1 text-sm text-white/55">{items.length ? t.trackIntro : t.trackEmpty}</p>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
        <svg viewBox="0 0 590 340" className="w-full lg:sticky lg:top-4" role="img" aria-label={t.trackTitle}>
          <path d={TRACK} fill="none" className="stroke-white/[0.08]" strokeWidth="26" strokeLinejoin="round" />
          <path d={TRACK} fill="none" className="stroke-white/15" strokeWidth="1.5" strokeDasharray="10 12" strokeLinejoin="round" />
          {/* start / finish */}
          <g transform="translate(120 287)" aria-hidden>
            {Array.from({ length: 6 }, (_, i) => (
              <rect key={i} x={i % 2 ? 4 : 0} y={i * 4.3} width="4" height="4.3" className="fill-white/70" />
            ))}
          </g>
          <path ref={pathRef} d={TRACK} fill="none" stroke="none" />
          <path ref={drawRef} d={TRACK} fill="none" stroke="var(--color-brand-600)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) =>
            i < reached ? (
              <g
                key={i}
                transform={`translate(${p.x} ${p.y})`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                className="cursor-default"
              >
                <g className="rider-marker">
                  <circle r={active === i ? 17 : 14} className={`${KIND_STYLE[items[i].kind]} transition-all`} stroke="var(--color-carbon-800)" strokeWidth="3" />
                  <text textAnchor="middle" dy="4.5" className={`font-display text-[13px] font-bold ${items[i].kind === "first_gp" || items[i].kind === "first_pole" ? "fill-ink" : items[i].kind === "title" ? "fill-black" : "fill-snow"}`}>
                    {i + 1}
                  </text>
                </g>
              </g>
            ) : null,
          )}
          <g ref={bikeRef} aria-hidden>
            <circle r="7" fill="var(--color-brand-500)" />
            <circle r="13" fill="none" stroke="var(--color-brand-500)" strokeOpacity="0.4" strokeWidth="2" className="animate-ping [transform-box:fill-box] [transform-origin:center]" />
          </g>
        </svg>
        {items.length > 0 && (
          <ol className="space-y-1.5">
            {items.map((m, i) => (
              <li
                key={i}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                className={`flex gap-3 px-2 py-1.5 transition duration-300 ${i < reached ? "translate-x-0 opacity-100" : "translate-x-3 opacity-0"} ${active === i ? "bg-white/[0.06]" : ""}`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full font-display text-xs font-bold ${
                    m.kind === "title" ? "bg-gold text-black" : m.kind === "first_podium" ? "bg-chart-podium text-snow" : m.kind.includes("win") ? "bg-chart-win text-snow" : "bg-white/80 text-ink"
                  }`}
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span className="min-w-0 text-sm">
                  <span className="font-semibold">
                    {m.year} · {t.kinds[m.kind]}
                  </span>
                  {m.category && <span className="text-white/50"> · {m.category}</span>}
                  {(m.event || m.circuit) && (
                    <span className="block truncate text-white/60">
                      {flag(m.country)} {m.event}
                      {m.circuit && m.circuit !== m.event && <span className="text-white/40"> — {m.circuit}</span>}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

/* ---------- Season chart: starts (track), podiums and wins per year ---------- */

function niceMax(v: number) {
  if (v <= 5) return 5;
  if (v <= 10) return 10;
  return Math.ceil(v / 5) * 5;
}

function SeasonChart({ detail, t }: { detail: RiderDetail; t: T }) {
  const rows = useMemo(() => {
    const starts = new Map<number, number>();
    for (const s of detail.seasons) starts.set(s.season, (starts.get(s.season) ?? 0) + s.starts);
    return seasonsByYear(detail.seasons).map((r) => ({ ...r, starts: starts.get(r.season) ?? 0 }));
  }, [detail.seasons]);
  const [table, setTable] = useState(false);
  const [active, setActive] = useState<number | null>(null);

  if (rows.length === 0) {
    return (
      <section aria-labelledby="rider-chart">
        <h3 id="rider-chart" className="font-display text-sm font-bold tracking-[0.2em] text-brand-500 uppercase">
          {t.chartTitle}
        </h3>
        <p className="mt-2 text-sm text-white/55">{t.chartEmpty}</p>
      </section>
    );
  }

  const hasStarts = rows.some((r) => r.starts > 0);
  const max = niceMax(Math.max(1, ...rows.map((r) => Math.max(r.starts, r.podiums))));
  const ticks = [0, max / 2, max];
  const H = 200;
  const every = rows.length > 14 ? 2 : 1;
  const a = active !== null ? rows[active] : null;

  return (
    <section aria-labelledby="rider-chart">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="rider-chart" className="font-display text-sm font-bold tracking-[0.2em] text-brand-500 uppercase">
            {t.chartTitle}
          </h3>
          <p className="mt-1 text-sm text-white/55">{t.chartIntro}</p>
        </div>
        <button type="button" onClick={() => setTable((v) => !v)} className="text-sm font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline">
          {table ? t.hideTable : t.showTable}
        </button>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/65">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-win" aria-hidden />
          {t.wins}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-podium" aria-hidden />
          {t.otherPodiums}
        </li>
        {hasStarts && (
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-white/[0.12]" aria-hidden />
            {t.starts}
          </li>
        )}
        {rows.some((r) => r.title) && (
          <li className="flex items-center gap-1.5">
            <Crown className="size-3 text-gold" />
            {t.champion}
          </li>
        )}
      </ul>

      {table ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm tabular-nums">
            <thead className="text-xs text-white/50 uppercase">
              <tr>
                <th className="py-2 pr-3 font-semibold">{t.season}</th>
                <th className="py-2 pr-3 font-semibold">{t.series}</th>
                <th className="py-2 pr-3 font-semibold">{t.constructor}</th>
                {hasStarts && <th className="py-2 pr-3 text-right font-semibold">{t.starts}</th>}
                <th className="py-2 pr-3 text-right font-semibold">{t.wins}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.podiums}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.poles}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.points}</th>
                <th className="py-2 text-right font-semibold">{t.position}</th>
              </tr>
            </thead>
            <tbody>
              {[...detail.seasons].reverse().map((s, i) => (
                <tr key={i} className="border-t border-white/[0.07]">
                  <td className="py-2 pr-3 font-semibold">{s.season}</td>
                  <td className="py-2 pr-3">{s.category}</td>
                  <td className="py-2 pr-3 text-white/65">{s.constructor || "—"}</td>
                  {hasStarts && <td className="py-2 pr-3 text-right">{s.starts}</td>}
                  <td className="py-2 pr-3 text-right">{s.wins}</td>
                  <td className="py-2 pr-3 text-right">{s.podiums}</td>
                  <td className="py-2 pr-3 text-right">{s.poles}</td>
                  <td className="py-2 pr-3 text-right">{s.points ?? "—"}</td>
                  <td className="py-2 text-right">
                    {s.position === 1 ? <Crown className="ml-auto size-4 text-gold" /> : (s.position ?? "—")}
                    {s.position === 1 && <span className="sr-only">1</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative mt-6 pl-8">
          {/* grid + y labels */}
          <div className="pointer-events-none absolute inset-y-0 right-0 left-8" style={{ height: H }} aria-hidden>
            {ticks.map((v) => (
              <div key={v} className="absolute inset-x-0 border-t border-white/[0.07]" style={{ bottom: (v / max) * H }}>
                <span className="absolute -top-2 -left-8 w-6 text-right text-[10px] text-white/40 tabular-nums">{v}</span>
              </div>
            ))}
          </div>
          <div className="relative flex items-end gap-[2px]" style={{ height: H }} onMouseLeave={() => setActive(null)}>
            {rows.map((r, i) => {
              const other = r.podiums - r.wins;
              return (
                <button
                  key={r.season}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  aria-label={`${r.season}: ${r.wins} ${t.wins}, ${r.podiums} ${t.podiums}${r.title ? `, ${t.champion}` : ""}`}
                  className={`relative flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-end outline-none ${active === i ? "bg-white/[0.04]" : ""} focus-visible:bg-white/[0.06]`}
                >
                  {hasStarts && r.starts > 0 && (
                    <span
                      className="rider-bar absolute bottom-0 w-full max-w-6 rounded-t bg-white/[0.08]"
                      style={{ height: (r.starts / max) * H, ...delay(i * 45) }}
                      aria-hidden
                    />
                  )}
                  {r.title && (
                    <Crown className="rider-bar relative mb-1 size-4 shrink-0 text-gold" />
                  )}
                  {other > 0 && (
                    <span
                      className="rider-bar relative w-full max-w-6 rounded-t bg-chart-podium"
                      style={{ height: Math.max(2, (other / max) * H - 2), marginBottom: r.wins > 0 ? 2 : 0, ...delay(120 + i * 45) }}
                      aria-hidden
                    />
                  )}
                  {r.wins > 0 && (
                    <span
                      className={`rider-bar relative w-full max-w-6 bg-chart-win ${other > 0 ? "" : "rounded-t"}`}
                      style={{ height: Math.max(2, (r.wins / max) * H), ...delay(120 + i * 45) }}
                      aria-hidden
                    />
                  )}
                </button>
              );
            })}
            {a && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute z-10 w-52 bg-carbon-950 p-3 text-xs shadow-xl ring-1 ring-white/15"
                style={
                  // Beside the hovered column (right of it in the first half, left of it after), so it never covers it.
                  (active + 0.5) / rows.length < 0.5
                    ? { top: 0, left: `calc(${((active + 1) / rows.length) * 100}% + 8px)` }
                    : { top: 0, right: `calc(${((rows.length - active) / rows.length) * 100}% + 8px)` }
                }
              >
                <p className="flex items-center gap-1.5 font-display text-base font-bold italic">
                  {a.season}
                  {a.title && (
                    <span className="flex items-center gap-1 text-xs text-gold not-italic">
                      <Crown className="size-3" /> {t.champion}
                    </span>
                  )}
                </p>
                {a.parts.length === 0 ? (
                  <p className="mt-1 text-white/50">—</p>
                ) : (
                  a.parts.map((p, k) => (
                    <div key={k} className="mt-1.5 border-t border-white/[0.08] pt-1.5">
                      <p className="text-white/60">
                        {p.category}
                        {p.constructor && ` · ${p.constructor}`}
                      </p>
                      <p className="mt-0.5 grid grid-cols-2 gap-x-3 tabular-nums">
                        <span>
                          {t.wins}: <b>{p.wins}</b>
                        </span>
                        <span>
                          {t.podiums}: <b>{p.podiums}</b>
                        </span>
                        {p.starts > 0 && (
                          <span>
                            {t.starts}: <b>{p.starts}</b>
                          </span>
                        )}
                        <span>
                          {t.poles}: <b>{p.poles}</b>
                        </span>
                        {p.points !== null && (
                          <span>
                            {t.points}: <b>{p.points}</b>
                          </span>
                        )}
                        {p.position !== null && (
                          <span>
                            {t.position}: <b>{p.position}</b>
                          </span>
                        )}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="mt-2 flex gap-[2px] border-t border-white/20 pt-1.5" aria-hidden>
            {rows.map((r, i) => (
              <span key={r.season} className="min-w-0 flex-1 text-center text-[10px] text-white/45 tabular-nums">
                {i % every === 0 || i === rows.length - 1 ? `’${String(r.season).slice(2)}` : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

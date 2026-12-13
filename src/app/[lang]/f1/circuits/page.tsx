import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { F1Nav } from "@/components/f1";
import { TrackMap } from "@/components/f1-circuit";
import { PageHero, flag } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { LocalTime } from "@/components/weekend-client";
import { CIRCUIT_SHAPES } from "@/content/circuits";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getLiveSeries, type LiveRace } from "@/lib/live";

export async function generateMetadata({ params }: PageProps<"/[lang]/f1/circuits">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.f1.circuitsTitle, description: dict.f1.circuitsSubtitle, alternates: alternatesFor(lang, "/f1/circuits") };
}

export default async function F1CircuitsPage({ params }: PageProps<"/[lang]/f1/circuits">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow="Formula 1" title={dict.f1.circuitsTitle} subtitle={dict.f1.circuitsSubtitle} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="circuits" />
      <div className="container-page py-12">
        <Suspense fallback={<div className="h-[40rem] animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Lists lang={lang} dict={dict} />
        </Suspense>
        <p className="mt-16 max-w-3xl border-t border-white/[0.07] pt-6 text-xs text-white/40">
          {dict.f1.mapCredit} {dict.live.disclaimer}
        </p>
      </div>
    </>
  );
}

async function Lists({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.f1;
  const { data, now } = await getLiveSeries("f1");
  const races = data?.races ?? [];
  const onCalendar = new Set(races.map((r) => r.circuitId));
  const historic = Object.entries(CIRCUIT_SHAPES)
    .filter(([id]) => !onCalendar.has(id))
    .sort((a, b) => (a[0] === "istanbul" ? -1 : b[0] === "istanbul" ? 1 : a[1].name.localeCompare(b[1].name)));
  const next = races.find((r) => new Date(r.end).getTime() >= now);
  return (
    <>
      {races.length > 0 && (
        <section aria-labelledby="season-circuits">
          <h2 id="season-circuits" className="display mb-8 text-4xl sm:text-5xl">
            {data!.calendarSeason} · {t.thisSeason}
          </h2>
          <ul className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {races.map((r) => (
              <CircuitCard key={r.id} id={r.circuitId ?? ""} name={r.circuit} place={r.place} race={r} isNext={r.id === next?.id} done={new Date(r.end).getTime() < now} lang={lang} dict={dict} />
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="historic-circuits" className="mt-20">
        <h2 id="historic-circuits" className="display mb-8 text-4xl sm:text-5xl">
          {t.historic}
        </h2>
        <ul className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {historic.map(([id, s]) => (
            <CircuitCard key={id} id={id} name={s.name} place={s.place} lang={lang} dict={dict} />
          ))}
        </ul>
      </section>
    </>
  );
}

function CircuitCard({
  id,
  name,
  place,
  race,
  isNext = false,
  done = false,
  lang,
  dict,
}: {
  id: string;
  name: string;
  place: string;
  race?: LiveRace;
  isNext?: boolean;
  done?: boolean;
  lang: Locale;
  dict: Dictionary;
}) {
  const shape = CIRCUIT_SHAPES[id];
  const body = (
    <>
      <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">
        <span className={isNext ? "text-brand-400" : undefined}>{race ? `R${race.round}` : ""}</span>
        {race && <LocalTime iso={race.start} lang={lang} format="date" />}
      </div>
      <div className={`mx-auto my-5 flex h-32 items-center justify-center ${done ? "text-white/35" : "text-white/80"} transition-colors group-hover:text-brand-500`}>
        {shape ? <TrackMap shape={shape} animated={false} className="max-h-32 w-full" title={name} /> : <span className="text-white/20">—</span>}
      </div>
      <p className="font-semibold leading-snug">{name}</p>
      <p className="text-sm text-white/50">
        {race ? `${flag(race.country)} ` : ""}
        {place}
      </p>
    </>
  );
  return (
    <li className="group relative bg-carbon-950 transition-colors hover:bg-carbon-900">
      {isNext && <span className="absolute inset-x-0 top-0 h-1 bg-brand-600" aria-hidden />}
      {id ? (
        <Link href={`/${lang}/f1/circuits/${id}`} className="block p-5">
          {body}
        </Link>
      ) : (
        <div className="p-5">{body}</div>
      )}
      <span className="sr-only">{dict.f1.circuits}</span>
    </li>
  );
}

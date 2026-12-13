import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/race";
import { SeriesSwitcher } from "@/components/series";
import { Suspense } from "react";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { getSeries } from "@/lib/series";
import { Arrow } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/series">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.series.title, description: dict.series.subtitle, alternates: alternatesFor(lang, "/series") };
}

export default async function SeriesHubPage({ params }: PageProps<"/[lang]/series">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.series;
  return (
    <>
      <PageHero eyebrow="Late Breaker" title={t.title} subtitle={t.subtitle} />
      <SeriesSwitcher lang={lang} dict={dict} active="" />
      <div className="container-page py-14">
        <Suspense fallback={<div className="h-[29rem] animate-pulse bg-white/[0.04]" aria-hidden />}>
          <SeriesGrid lang={lang} dict={dict} />
        </Suspense>
      </div>
    </>
  );
}

async function SeriesGrid({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.series;
  const series = await load("series", getSeries, []);
  return (
    <ul className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3">
      {series.map((s, i) => (
        <li key={s.slug} data-reveal style={{ "--delay": `${i * 60}ms`, "--team": s.color } as React.CSSProperties} className="group relative isolate overflow-hidden bg-carbon-950">
          <span className="absolute inset-x-0 top-0 h-1 bg-(--team)" aria-hidden />
          <span lang="en" className="display pointer-events-none absolute -right-2 -bottom-5 -z-10 text-8xl text-transparent opacity-30 [-webkit-text-stroke:1.5px_var(--team)]" aria-hidden>
            {s.short}
          </span>
          <Link href={`/${lang}${s.live ?? `/series/${s.slug}`}`} className="flex h-full min-h-56 flex-col p-7">
            <span className={`self-start rounded-sm px-2 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase ${s.live ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-white/55"}`}>
              {s.live ? t.live : t.soon}
            </span>
            <h2 className="display mt-4 text-4xl group-hover:text-(--team)">{s.name[lang]}</h2>
            <p className="mt-3 max-w-sm leading-7 text-white/65">{s.blurb[lang]}</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-bold tracking-[0.16em] text-white/50 uppercase group-hover:text-white">
              {s.live ? t.open : t.preview} <Arrow className="size-4" />
            </span>
          </Link>
        </li>
      ))}
      <li className="group relative isolate overflow-hidden bg-carbon-950" data-reveal>
        <span className="absolute inset-x-0 top-0 h-1 bg-[#e30a17]" aria-hidden />
        <Link href={`/${lang}/turkiye`} className="flex h-full min-h-56 flex-col p-7">
          <span className="text-3xl" aria-hidden>
            🇹🇷
          </span>
          <h2 className="display mt-4 text-4xl group-hover:text-[#ff3b46]">{dict.turkish.title}</h2>
          <p className="mt-3 max-w-sm leading-7 text-white/65">{dict.turkish.subtitle}</p>
          <span className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-bold tracking-[0.16em] text-white/50 uppercase group-hover:text-white">
            {t.open} <Arrow className="size-4" />
          </span>
        </Link>
      </li>
    </ul>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AthleteCard } from "@/components/athletes";
import { PageHero } from "@/components/race";
import { SeriesSwitcher } from "@/components/series";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getAthletes } from "@/lib/athletes";
import { load } from "@/lib/load";
import { getSeries, getSeriesBySlug } from "@/lib/series";
import { seriesOf } from "@/lib/series-format";

export async function generateMetadata({ params }: PageProps<"/[lang]/series/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const s = hasLocale(lang) ? await getSeriesBySlug(slug).catch(() => undefined) : undefined;
  if (!hasLocale(lang) || !s) return {};
  const dict = await getDictionary(lang);
  return { title: `${s.name[lang]} · ${dict.series.comingTitle}`, description: s.blurb[lang], alternates: alternatesFor(lang, `/series/${slug}`) };
}

export default async function ComingSeriesPage({ params }: PageProps<"/[lang]/series/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const s = await load("series", () => getSeriesBySlug(slug), undefined);
  if (!s) notFound();
  if (s.live) redirect(`/${lang}${s.live}`);
  const dict = await getDictionary(lang);
  const t = dict.series;
  return (
    <>
      <PageHero eyebrow={t.comingTitle} title={s.name[lang]} subtitle={s.blurb[lang]} />
      <SeriesSwitcher lang={lang} dict={dict} active={s.slug} />
      <div className="container-page py-14" style={{ "--team": s.color } as React.CSSProperties}>
        <section data-coming-soon className="relative overflow-hidden border border-white/10 bg-carbon-900 p-6 sm:p-10">
          <span className="absolute inset-y-0 left-0 w-1.5 bg-(--team)" aria-hidden />
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-white/60 uppercase">
            <span className="relative flex size-2.5" aria-hidden>
              <span className="absolute inset-0 animate-ping rounded-full bg-(--team) opacity-70" />
              <span className="relative size-2.5 rounded-full bg-(--team)" />
            </span>
            {t.comingTitle}
          </p>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/80">{t.comingText.replace("{name}", s.name[lang])}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {t.plans.map((p) => (
              <li key={p} className="flex items-start gap-3 text-white/70">
                <span className="mt-2 size-1.5 shrink-0 rotate-45 bg-(--team)" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href={`/${lang}/newsletter`} className="btn-race">
              {t.notify}
            </Link>
            <Link href={`/${lang}/f1`} className="self-center text-white/60 underline underline-offset-4 hover:text-white">
              {t.meanwhile}
            </Link>
          </div>
        </section>
        <Suspense fallback={null}>
          <Followed lang={lang} dict={dict} slug={s.slug} />
        </Suspense>
      </div>
    </>
  );
}

async function Followed({ lang, dict, slug }: { lang: Locale; dict: Dictionary; slug: string }) {
  const [all, series] = await Promise.all([load("athletes", () => getAthletes(lang), []), load("series", getSeries, [])]);
  const athletes = all.filter((a) => seriesOf(series, a.series)?.slug === slug).sort((a, b) => Number(b.nationality === "TR") - Number(a.nationality === "TR"));
  if (athletes.length === 0) return null;
  return (
    <section aria-labelledby="series-athletes" className="mt-16">
      <h2 id="series-athletes" className="display mb-8 text-4xl">
        {dict.series.athletesHere}
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {athletes.map((a, i) => (
          <AthleteCard key={a.slug} athlete={a} lang={lang} dict={dict} index={i} standing={null} />
        ))}
      </ul>
    </section>
  );
}

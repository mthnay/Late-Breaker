import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLink, CtaBanner, DriverCard, EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { DISCIPLINES, getDrivers } from "@/lib/drivers";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/team">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.team.title, description: dict.team.subtitle, alternates: alternatesFor(lang, "/team") };
}

export default async function TeamPage({ params }: PageProps<"/[lang]/team">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.team;
  return (
    <>
      <PageHero eyebrow={dict.nav.team} title={t.title} subtitle={t.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="team" />
      <section className="container-page grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr]">
        <p className="display text-4xl text-balance sm:text-5xl" data-reveal="left">
          {t.lead}
        </p>
        <div className="space-y-5 text-lg leading-8 text-white/65" data-reveal="right">
          {t.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </section>
      <Suspense fallback={<div className="container-page h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
        <Roster lang={lang} dict={dict} />
      </Suspense>
      <div className="container-page pb-20" data-reveal>
        <ArrowLink href={`/${lang}/athletes`}>{dict.nav.athletes}</ArrowLink>
      </div>
      <CtaBanner lang={lang} dict={dict} />
    </>
  );
}

async function Roster({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const drivers = await load("team", () => getDrivers(lang), []);
  if (drivers.length === 0) {
    return (
      <div className="container-page pb-20">
        <EmptyState>{dict.team.empty}</EmptyState>
      </div>
    );
  }
  return (
    <div className="container-page space-y-20 pb-24">
      {DISCIPLINES.map((d) => {
        const list = drivers.filter((x) => x.discipline === d);
        if (list.length === 0) return null;
        return (
          <section key={d}>
            <h2 className="flex items-center gap-4" data-reveal>
              <span className="display text-5xl">{dict.disciplines[d]}</span>
              <span className="h-px flex-1 bg-gradient-to-r from-brand-600 to-transparent" />
              <span className="font-display text-xl font-bold text-white/40 italic">{String(list.length).padStart(2, "0")}</span>
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {list.map((driver, i) => (
                <DriverCard key={driver.slug} driver={driver} lang={lang} dict={dict} index={i} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

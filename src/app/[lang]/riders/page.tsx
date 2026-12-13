import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLink, EmptyState, PageHero } from "@/components/race";
import { RidersBrowser } from "@/components/riders";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { getRiders } from "@/lib/riders";
import { MOTO_ENABLED } from "@/lib/features";

export async function generateMetadata({ params }: PageProps<"/[lang]/riders">): Promise<Metadata> {
  const { lang } = await params;
  if (!MOTO_ENABLED || !hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.riders.title, description: dict.riders.subtitle, alternates: alternatesFor(lang, "/riders") };
}

export default async function RidersPage({ params }: PageProps<"/[lang]/riders">) {
  const { lang } = await params;
  // Motorcycle pages are switched off for now (see lib/features.ts).
  if (!MOTO_ENABLED || !hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.riders;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="riders" />
      <section className="container-page pt-14">
        <p role="note" className="border-l-4 border-brand-600 bg-white/[0.04] p-5 text-sm text-white/65 sm:p-6" data-reveal>
          {t.disclaimer}{" "}
          <span className="mt-2 block">
            <ArrowLink href={`/${lang}/athletes`}>{dict.nav.athletes}</ArrowLink>
          </span>
        </p>
      </section>
      <Suspense
        fallback={
          <div className="container-page grid grid-cols-2 gap-5 py-16 md:grid-cols-3 xl:grid-cols-4" aria-hidden>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse bg-white/[0.04]" />
            ))}
          </div>
        }
      >
        <List lang={lang} dict={dict} />
      </Suspense>
    </>
  );
}

async function List({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const riders = await load("riders", () => getRiders(), []);
  if (riders.length === 0) {
    return (
      <div className="container-page py-14">
        <EmptyState>{dict.riders.empty}</EmptyState>
      </div>
    );
  }
  return <RidersBrowser riders={riders} lang={lang} t={dict.riders} />;
}

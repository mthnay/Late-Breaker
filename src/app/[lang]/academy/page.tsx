import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { CtaBanner, EmptyState, PageHero, ProgramCard } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getActiveServices } from "@/lib/services";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/academy">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.academy.title, description: dict.academy.subtitle, alternates: alternatesFor(lang, "/academy") };
}

export default async function AcademyPage({ params }: PageProps<"/[lang]/academy">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.academy;
  return (
    <>
      <PageHero eyebrow={dict.home.academyEyebrow} title={t.title} subtitle={t.subtitle} />
      <section className="container-page py-16">
        <Suspense fallback={<div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Programs lang={lang} dict={dict} />
        </Suspense>
      </section>

      <section className="border-y border-white/[0.06] bg-carbon-950 py-24">
        <div className="container-page">
          <h2 className="display text-5xl sm:text-6xl" data-reveal>
            {t.stepsTitle}
          </h2>
          <ol className="mt-12 grid gap-px bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-4">
            {t.steps.map((s, i) => (
              <li key={s.title} data-reveal style={{ "--delay": `${i * 100}ms` } as CSSProperties} className="relative bg-carbon-950 p-8">
                <span className="display text-6xl text-brand-600">0{i + 1}</span>
                <h3 className="display mt-4 text-3xl">{s.title}</h3>
                <p className="mt-3 text-white/60">{s.text}</p>
                {i < t.steps.length - 1 && (
                  <span className="absolute top-12 -right-3 z-10 hidden text-2xl text-brand-600 lg:block" aria-hidden>
                    ›
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page grid items-center gap-10 py-24 lg:grid-cols-2">
        <h2 className="display text-5xl sm:text-7xl" data-reveal="left">
          {t.safetyTitle}
        </h2>
        <ul className="space-y-4" data-reveal="right">
          {t.safety.map((s) => (
            <li key={s} className="flex items-center gap-4 border-b border-white/[0.07] pb-4 text-lg">
              <span className="grid size-8 shrink-0 place-items-center bg-brand-600 text-snow text-sm font-bold" aria-hidden>
                ✓
              </span>
              {s}
            </li>
          ))}
        </ul>
      </section>
      <CtaBanner lang={lang} dict={dict} />
    </>
  );
}

async function Programs({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const programs = await load("programs", () => getActiveServices(lang), []);
  if (programs.length === 0) return <EmptyState>{dict.academy.empty}</EmptyState>;
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {programs.map((p, i) => (
        <ProgramCard key={p.slug} program={p} lang={lang} dict={dict} index={i} />
      ))}
    </div>
  );
}

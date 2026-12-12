import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CtaBanner, EmptyState, EventRow, PageHero } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getEvents, isEventDiscipline, type EventDiscipline } from "@/lib/events";

export async function generateMetadata({ params }: PageProps<"/[lang]/calendar">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.calendar.title, description: dict.calendar.subtitle, alternates: alternatesFor(lang, "/calendar") };
}

export default async function CalendarPage({ params, searchParams }: PageProps<"/[lang]/calendar">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.nav.calendar} title={dict.calendar.title} subtitle={dict.calendar.subtitle} />
      <section className="container-page py-16">
        <Suspense fallback={<ListSkeleton />}>
          <CalendarList lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </section>
      <CtaBanner lang={lang} dict={dict} />
    </>
  );
}

const FILTERS = ["all", "moto", "auto"] as const;

async function CalendarList({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const d = (await searchParams).d;
  const filter: EventDiscipline | null = typeof d === "string" && isEventDiscipline(d) && d !== "both" ? d : null;
  const { upcoming, past } = await getEvents(lang);
  // Events open to both disciplines appear under either filter.
  const match = (e: { discipline: EventDiscipline }) => !filter || e.discipline === filter || e.discipline === "both";
  const t = dict.calendar;

  return (
    <>
      <nav className="flex flex-wrap gap-2" aria-label={dict.disciplines.all}>
        {FILTERS.map((f) => {
          const active = (f === "all" && !filter) || f === filter;
          return (
            <Link
              key={f}
              href={f === "all" ? `/${lang}/calendar` : `/${lang}/calendar?d=${f}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className="px-5 py-2 font-display text-sm font-bold tracking-[0.15em] uppercase italic ring-1 ring-white/15 transition hover:ring-white/40 aria-[current=page]:bg-brand-600 aria-[current=page]:text-snow aria-[current=page]:ring-brand-600"
            >
              {dict.disciplines[f]}
            </Link>
          );
        })}
      </nav>

      <h2 className="eyebrow mt-14">{t.upcoming}</h2>
      <div className="mt-4">
        {upcoming.filter(match).length ? (
          upcoming.filter(match).map((e, i) => <EventRow key={e.slug} event={e} lang={lang} dict={dict} index={i} />)
        ) : (
          <EmptyState>{t.empty}</EmptyState>
        )}
      </div>

      {past.filter(match).length > 0 && (
        <>
          <h2 className="eyebrow mt-20">{t.past}</h2>
          <div className="mt-4 opacity-80">
            {past.filter(match).map((e, i) => (
              <EventRow key={e.slug} event={e} lang={lang} dict={dict} index={i} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse bg-white/[0.04]" />
      ))}
    </div>
  );
}

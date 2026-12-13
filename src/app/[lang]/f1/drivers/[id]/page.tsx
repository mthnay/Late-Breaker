import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  About,
  CareerStats,
  DriverHero,
  DriverNews,
  F1Nav,
  Highlight,
  JuniorTable,
  RecentResults,
  SeasonTable,
  TeamTimeline,
  achievementOf,
} from "@/components/f1";
import { Arrow } from "@/components/icons";
import { LiveSection } from "@/components/live";
import { EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { teamColor } from "@/lib/f1-teams";
import { F1_DRIVER_ID_RE, getF1Notes, noteFor, withPhoto, type F1NoteRow } from "@/lib/f1-notes";
import { getHeadlines } from "@/lib/live";
import { normName } from "@/lib/live/http";
import { cachedF1Driver, type F1DriverProfile } from "@/lib/live/f1-drivers";
import { cachedWikiPhotos } from "@/lib/live/wiki-photos";
import { load, requestNow } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/f1/drivers/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !F1_DRIVER_ID_RE.test(id)) return {};
  const profile = await cachedF1Driver(id).catch(() => null);
  if (!profile) return {};
  const d = profile.driver;
  const description = [d.teamName, d.nationality, `${profile.career.wins} GP`].filter(Boolean).join(" · ");
  return { title: d.name, description, alternates: alternatesFor(lang, `/f1/drivers/${id}`) };
}

export default async function F1DriverPage({ params }: PageProps<"/[lang]/f1/drivers/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !F1_DRIVER_ID_RE.test(id)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense fallback={<ProfileSkeleton dict={dict} />}>
      <Profile id={id} lang={lang} dict={dict} />
    </Suspense>
  );
}

async function Profile({ id, lang, dict }: { id: string; lang: Locale; dict: Dictionary }) {
  const t = dict.f1;
  const [profile, notes] = await Promise.all([
    load<F1DriverProfile | null | "unavailable">(`f1:driver:${id}`, () => cachedF1Driver(id), "unavailable"),
    load("f1:notes", getF1Notes, new Map<string, F1NoteRow>()),
  ]);
  // Unknown id → 404; the data source being down → a notice (the page comes back by itself).
  if (profile === null) notFound();
  if (profile === "unavailable") return <Unavailable lang={lang} dict={dict} />;
  const photos = profile.wikipedia ? await load(`f1:wiki-photo:${id}`, () => cachedWikiPhotos([profile.wikipedia!]), {}) : {};
  const note = withPhoto(noteFor(notes.get(id), lang), photos[profile.wikipedia ?? ""]);
  const now = await requestNow();
  const { driver: d, career } = profile;
  const surname = normName(d.familyName);
  const headlines = (await getHeadlines(lang, 60)).filter((h) => ` ${normName(h.title)} `.includes(` ${surname} `)).slice(0, 6);

  return (
    <div style={{ "--team": teamColor(d.teamId) } as React.CSSProperties}>
      <DriverHero profile={profile} note={note} lang={lang} dict={dict} now={now} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="drivers" />
      <div className="container-page py-12">
        <Link href={`/${lang}/f1/drivers`} className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white">
          <Arrow dir="left" className="size-4" /> {t.allDrivers}
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <Highlight text={achievementOf(career, t, note?.highlight ?? "")} debut={career.firstRace} dict={dict} />
          <CareerStats career={career} dict={dict} />
        </div>

        {note?.bio && (
          <LiveSection title={t.about}>
            <About note={note} />
          </LiveSection>
        )}

        <LiveSection title={t.teams}>
          <TeamTimeline career={career} dict={dict} />
        </LiveSection>

        <div className="grid gap-x-12 lg:grid-cols-2">
          <LiveSection title={t.recent}>
            {career.recent.length ? <RecentResults career={career} lang={lang} dict={dict} /> : <EmptyState>{t.noFinish}</EmptyState>}
          </LiveSection>
          <LiveSection title={t.junior}>
            <JuniorTable note={note} dict={dict} />
          </LiveSection>
        </div>

        <LiveSection title={t.seasons}>
          <SeasonTable career={career} dict={dict} />
        </LiveSection>

        <LiveSection title={t.news}>
          <DriverNews note={note} headlines={headlines} lang={lang} dict={dict} name={d.name} />
        </LiveSection>

        <p className="mt-16 max-w-3xl border-t border-white/[0.07] pt-6 text-xs text-white/40">
          {t.sourceNote} {dict.live.disclaimer}
        </p>
      </div>
    </div>
  );
}

function Unavailable({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <>
      <PageHero eyebrow="Formula 1" title={dict.f1.driversTitle} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <div className="container-page py-12">
        <EmptyState>{dict.live.unavailable}</EmptyState>
      </div>
    </>
  );
}

function ProfileSkeleton({ dict }: { dict: Dictionary }) {
  return (
    <div className="container-page pt-44 pb-20" aria-busy>
      <p className="sr-only">{dict.f1.loading}</p>
      <div className="h-6 w-32 animate-pulse bg-white/[0.06]" aria-hidden />
      <div className="mt-6 h-24 w-3/4 animate-pulse bg-white/[0.06]" aria-hidden />
      <div className="mt-12 grid gap-px sm:grid-cols-5" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse bg-white/[0.04]" />
        ))}
      </div>
    </div>
  );
}

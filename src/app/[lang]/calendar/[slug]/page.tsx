import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/motion";
import {
  DateBadge,
  KindTag,
  NewsCard,
  Paragraphs,
  ResultsTable,
  SpeedLines,
  TrackArt,
  flag,
} from "@/components/race";
import {
  AddToCalendar,
  Breadcrumbs,
  RoundTag,
  SessionTimetable,
  StatusBadge,
  TrackFacts,
} from "@/components/weekend";
import {
  LocalTime,
  ShareBar,
  TimeZoneSwitch,
} from "@/components/weekend-client";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import {
  eventEnd,
  eventStart,
  getEvents,
  getResults,
  liveStatus,
} from "@/lib/events";
import { sessionName } from "@/lib/ics";
import { mediaUrl } from "@/lib/media";
import { getPosts } from "@/lib/posts";
import { site } from "@/lib/site";
import { formatRange } from "@/lib/time";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/calendar/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const event = (await getEvents(lang).catch(() => null))?.all.find(
    (e) => e.slug === slug,
  );
  if (!event) return {};
  const img = mediaUrl(event.image_id);
  const description =
    event.summary ||
    `${formatRange(event.starts_at, event.ends_at, lang)} · ${event.venue}`;
  return {
    title: event.title,
    description,
    alternates: alternatesFor(lang, `/calendar/${slug}`),
    openGraph: {
      title: event.title,
      description,
      ...(img ? { images: [img] } : {}),
    },
  };
}

const iso = (d: Date | string) => new Date(d).toISOString();

export default async function EventPage({
  params,
}: PageProps<"/[lang]/calendar/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, { all, now }] = await Promise.all([
    getDictionary(lang),
    getEvents(lang),
  ]);
  const event = all.find((e) => e.slug === slug);
  if (!event) notFound();
  const [results, news] = await Promise.all([
    getResults(event.id),
    getPosts(lang, { limit: 3 }),
  ]);
  const t = dict.calendar;
  const w = dict.weekend;
  const img = mediaUrl(event.image_id);
  const status = liveStatus(eventStart(event), eventEnd(event), now);
  const upcoming = status !== "done";
  const registerHref =
    event.registration_url ||
    `/${lang}/contact?topic=other&event=${encodeURIComponent(event.title)}`;
  const url = `${site.url}/${lang}/calendar/${event.slug}`;
  const nextSession = event.sessions.find(
    (s) => new Date(s.starts_at).getTime() > now,
  );

  // Neighbouring rounds of the same season and discipline.
  const series = event.round
    ? all.filter(
        (e) =>
          e.round &&
          e.season === event.season &&
          e.discipline === event.discipline,
      )
    : [];
  const at = series.findIndex((e) => e.id === event.id);
  const prev = at > 0 ? series[at - 1] : null;
  const next = at >= 0 && at < series.length - 1 ? series[at + 1] : null;

  // schema.org SportsEvent for search engines, with sessions as sub-events.
  const location =
    event.venue || event.city
      ? {
          "@type": "Place",
          name: event.venue || event.city,
          address: [event.city, event.country].filter(Boolean).join(", "),
        }
      : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: event.title,
    url,
    startDate: iso(event.starts_at),
    ...(event.ends_at ? { endDate: iso(event.ends_at) } : {}),
    ...(event.summary ? { description: event.summary } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(location ? { location } : {}),
    ...(img ? { image: `${site.url}${img}` } : {}),
    organizer: {
      "@type": "SportsOrganization",
      name: site.name,
      url: site.url,
    },
    ...(event.sessions.length
      ? {
          subEvent: event.sessions.map((s) => ({
            "@type": "SportsEvent",
            name: `${event.title} · ${sessionName(s, w)}`,
            startDate: iso(s.starts_at),
            ...(s.ends_at ? { endDate: iso(s.ends_at) } : {}),
            ...(location ? { location } : {}),
          })),
        }
      : {}),
  };

  return (
    <>
      <section className="relative isolate overflow-hidden bg-carbon-950 pt-32 pb-14 sm:pt-40">
        {img ? (
          <>
            <Image
              src={img}
              alt=""
              fill
              unoptimized
              priority
              sizes="100vw"
              className="-z-20 object-cover opacity-40"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-carbon-950 via-carbon-950/70 to-carbon-950/30" />
          </>
        ) : (
          <TrackArt
            className="absolute inset-0 -z-10 size-full text-white/[0.04] opacity-35"
            animated
          />
        )}
        <SpeedLines />
        {event.round && (
          <span
            className="display text-outline pointer-events-none absolute -right-4 -bottom-10 -z-10 text-[16rem] leading-none select-none sm:text-[22rem]"
            aria-hidden
          >
            R{String(event.round).padStart(2, "0")}
          </span>
        )}
        <div className="container-page">
          <Breadcrumbs
            lang={lang}
            dict={dict}
            items={[
              { label: dict.nav.calendar, href: `/${lang}/calendar` },
              { label: event.title },
            ]}
          />
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end">
            <DateBadge date={event.starts_at} lang={lang} large />
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <KindTag
                  kind={event.kind}
                  discipline={event.discipline}
                  dict={dict}
                />
                <RoundTag event={event} dict={dict} className="text-sm" />
                <StatusBadge status={status} dict={dict} />
              </div>
              <h1 className="display mt-3 animate-rise text-5xl sm:text-7xl lg:text-8xl">
                {event.title}
              </h1>
            </div>
          </div>
          <dl className="mt-10 grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">
                {t.date}
              </dt>
              <dd className="mt-1 text-lg font-semibold">
                {formatRange(event.starts_at, event.ends_at, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">
                {nextSession ? sessionName(nextSession, w) : t.time}
              </dt>
              <dd className="mt-1 text-lg font-semibold">
                <LocalTime
                  iso={iso(nextSession?.starts_at ?? event.starts_at)}
                  lang={lang}
                  format="dayTime"
                />
              </dd>
            </div>
            {(event.venue || event.city) && (
              <div>
                <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">
                  {t.venue}
                </dt>
                <dd className="mt-1 text-lg font-semibold">
                  {[event.venue, event.city].filter(Boolean).join(", ")}{" "}
                  {flag(event.country)}
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <TimeZoneSwitch labels={w} />
            {upcoming && (
              <AddToCalendar event={event} lang={lang} dict={dict} />
            )}
            {event.stream_url && (
              <a
                href={event.stream_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-race px-5 py-2.5 text-sm"
              >
                ▶ {w.watchLive}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-14 py-16 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          {event.summary && (
            <p className="mb-8 text-xl leading-8 text-white">{event.summary}</p>
          )}
          {event.body && <Paragraphs text={event.body} />}

          {event.sessions.length > 0 && (
            <div className={event.summary || event.body ? "mt-14" : ""}>
              <h2 className="display mb-8 text-5xl">{w.sessions}</h2>
              <SessionTimetable
                sessions={event.sessions}
                lang={lang}
                dict={dict}
                now={now}
              />
            </div>
          )}

          {(results.length > 0 || !upcoming) && (
            <div className="mt-14">
              <h2 className="display mb-8 text-5xl">{t.results}</h2>
              {results.length > 0 ? (
                <ResultsTable results={results} lang={lang} dict={dict} />
              ) : (
                <p className="text-white/50">{t.noResults}</p>
              )}
            </div>
          )}
        </div>

        <aside className="h-fit space-y-10 lg:sticky lg:top-24">
          {upcoming && (
            <div className="space-y-6 bg-carbon-800 p-7 ring-1 ring-white/[0.07]">
              <p className="eyebrow">
                {nextSession
                  ? `${sessionName(nextSession, w)} · ${dict.countdown.startsIn}`
                  : dict.countdown.startsIn}
              </p>
              <Countdown
                to={iso(nextSession?.starts_at ?? event.starts_at)}
                labels={dict.countdown}
                compact
              />
              <div>
                <h2 className="display text-3xl">{t.registerTitle}</h2>
                <p className="mt-2 text-white/60">{t.registerText}</p>
              </div>
              <a
                href={registerHref}
                {...(event.registration_url
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="btn-race w-full"
              >
                {t.register}
              </a>
            </div>
          )}
          {(event.broadcast || event.stream_url) && (
            <div>
              <p className="eyebrow">{w.watch}</p>
              {event.broadcast && (
                <p className="mt-4 text-lg font-semibold">{event.broadcast}</p>
              )}
              {event.stream_url && (
                <a
                  href={event.stream_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-line mt-4"
                >
                  ▶ {w.watchLive}
                </a>
              )}
            </div>
          )}
          <TrackFacts event={event} lang={lang} dict={dict} />
          <ShareBar url={url} title={event.title} labels={dict.share} />
        </aside>
      </section>

      {(prev || next) && (
        <nav aria-label={w.round} className="container-page">
          <div className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2">
            {[prev, next].map((e, i) =>
              e ? (
                <Link
                  key={e.id}
                  href={`/${lang}/calendar/${e.slug}`}
                  className={`group bg-carbon-950 p-6 transition hover:bg-carbon-900 sm:p-8 ${i === 1 ? "sm:text-right" : ""}`}
                >
                  <span className="text-xs font-bold tracking-[0.2em] text-white/45 uppercase">
                    {i === 0 ? `← ${w.prev}` : `${w.nextRound} →`} ·{" "}
                    <RoundTag event={e} dict={dict} />
                  </span>
                  <span className="display mt-2 block text-3xl transition group-hover:text-brand-400">
                    {e.title}
                  </span>
                  <span className="mt-1 block text-sm text-white/50">
                    {formatRange(e.starts_at, e.ends_at, lang)}
                  </span>
                </Link>
              ) : (
                <span key={i} className="hidden bg-carbon-950 sm:block" />
              ),
            )}
          </div>
        </nav>
      )}

      {news.length > 0 && (
        <section className="container-page py-20">
          <h2 className="eyebrow">{w.related}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {news.map((p, i) => (
              <NewsCard
                key={p.slug}
                post={p}
                lang={lang}
                dict={dict}
                index={i}
              />
            ))}
          </div>
        </section>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}

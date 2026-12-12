import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/motion";
import { DateBadge, KindTag, Paragraphs, ResultsTable, SpeedLines, TrackArt, flag } from "@/components/race";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { eventEnd, getEvent, getResults } from "@/lib/events";
import { mediaUrl } from "@/lib/media";
import { formatRange, formatTime, isFuture } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/[lang]/calendar/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const event = await getEvent(lang, slug).catch(() => null);
  if (!event) return {};
  const img = mediaUrl(event.image_id);
  const description = event.summary || `${formatRange(event.starts_at, event.ends_at, lang)} · ${event.venue}`;
  return {
    title: event.title,
    description,
    alternates: alternatesFor(lang, `/calendar/${slug}`),
    openGraph: { title: event.title, description, ...(img ? { images: [img] } : {}) },
  };
}

export default async function EventPage({ params }: PageProps<"/[lang]/calendar/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, event] = await Promise.all([getDictionary(lang), getEvent(lang, slug)]);
  if (!event) notFound();
  const results = await getResults(event.id);
  const t = dict.calendar;
  const img = mediaUrl(event.image_id);
  const upcoming = isFuture(eventEnd(event));
  const registerHref =
    event.registration_url || `/${lang}/contact?topic=other&event=${encodeURIComponent(event.title)}`;

  // schema.org SportsEvent for search engines.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: event.title,
    startDate: new Date(event.starts_at).toISOString(),
    ...(event.ends_at ? { endDate: new Date(event.ends_at).toISOString() } : {}),
    ...(event.summary ? { description: event.summary } : {}),
    ...(event.venue || event.city
      ? { location: { "@type": "Place", name: event.venue || event.city, address: [event.city, event.country].filter(Boolean).join(", ") } }
      : {}),
  };

  return (
    <>
      <section className="relative isolate overflow-hidden bg-carbon-950 pt-32 pb-14 sm:pt-40">
        {img ? (
          <>
            <Image src={img} alt="" fill unoptimized priority sizes="100vw" className="-z-20 object-cover opacity-40" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-carbon-950 via-carbon-950/70 to-carbon-950/30" />
          </>
        ) : (
          <TrackArt className="absolute inset-0 -z-10 size-full text-white/[0.04] opacity-35" animated />
        )}
        <SpeedLines />
        <div className="container-page">
          <Link href={`/${lang}/calendar`} className="text-sm text-white/50 hover:text-white">
            ← {t.back}
          </Link>
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end">
            <DateBadge date={event.starts_at} lang={lang} large />
            <div>
              <KindTag kind={event.kind} discipline={event.discipline} dict={dict} />
              <h1 className="display mt-3 animate-rise text-5xl sm:text-7xl lg:text-8xl">{event.title}</h1>
            </div>
          </div>
          <dl className="mt-10 grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">{t.date}</dt>
              <dd className="mt-1 text-lg font-semibold">{formatRange(event.starts_at, event.ends_at, lang)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">{t.time}</dt>
              <dd className="mt-1 text-lg font-semibold">{formatTime(event.starts_at, lang)} (GMT+3)</dd>
            </div>
            {(event.venue || event.city) && (
              <div>
                <dt className="text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">{t.venue}</dt>
                <dd className="mt-1 text-lg font-semibold">
                  {[event.venue, event.city].filter(Boolean).join(", ")} {flag(event.country)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="container-page grid gap-14 py-16 lg:grid-cols-[2fr_1fr]">
        <div>
          {event.summary && <p className="mb-8 text-xl leading-8 text-white">{event.summary}</p>}
          {event.body && <Paragraphs text={event.body} />}
          {(results.length > 0 || !upcoming) && (
            <div className="mt-14">
              <h2 className="display mb-8 text-5xl">{t.results}</h2>
              {results.length > 0 ? <ResultsTable results={results} lang={lang} dict={dict} /> : <p className="text-white/50">{t.noResults}</p>}
            </div>
          )}
        </div>
        {upcoming && (
          <aside className="h-fit space-y-6 bg-carbon-800 p-7 ring-1 ring-white/[0.07] lg:sticky lg:top-24">
            <p className="eyebrow">{dict.countdown.startsIn}</p>
            <Countdown to={new Date(event.starts_at).toISOString()} labels={dict.countdown} compact />
            <div>
              <h2 className="display text-3xl">{t.registerTitle}</h2>
              <p className="mt-2 text-white/60">{t.registerText}</p>
            </div>
            <a
              href={registerHref}
              {...(event.registration_url ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="btn-race w-full"
            >
              {t.register}
            </a>
          </aside>
        )}
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

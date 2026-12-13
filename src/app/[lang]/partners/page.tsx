import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { CountUp } from "@/components/motion";
import { CtaBanner, PageHero, SpeedLines } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getTeamStats } from "@/lib/events";
import { load } from "@/lib/load";
import { mediaImage } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import { getPackages, getSponsors, SPONSOR_TIERS, type PublicPackage } from "@/lib/sponsors";
import { getMonthlyViews } from "@/lib/stats";
import { Arrow } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/partners">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.partners.title, description: dict.partners.subtitle, alternates: alternatesFor(lang, "/partners") };
}

const delay = (i: number) => ({ "--delay": `${i * 90}ms` }) as CSSProperties;

export default async function PartnersPage({ params }: PageProps<"/[lang]/partners">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.partners;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle}>
        <Suspense fallback={null}>
          <MediaKit lang={lang} dict={dict} />
        </Suspense>
      </PageHero>

      <section className="container-page py-20">
        <h2 className="display text-5xl sm:text-6xl" data-reveal>
          {t.whyTitle}
        </h2>
        <ul className="mt-12 grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
          {t.why.map((w, i) => (
            <li key={w.title} data-reveal style={delay(i)} className="group relative bg-ink p-7 transition-colors hover:bg-carbon-900">
              <span className="display text-outline text-6xl leading-none transition group-hover:text-brand-600/40" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="display mt-6 text-2xl">{w.title}</h3>
              <p className="mt-3 text-white/60">{w.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <Suspense fallback={null}>
        <Reach lang={lang} dict={dict} />
      </Suspense>

      <section className="container-page py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">{t.eyebrow}</p>
            <h2 className="display mt-3 text-5xl sm:text-6xl">{t.packagesTitle}</h2>
          </div>
          <p className="max-w-md text-white/60">{t.packagesText}</p>
        </div>
        <Suspense fallback={<div className="mt-12 h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Packages lang={lang} dict={dict} />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <CurrentSponsors dict={dict} />
      </Suspense>

      <CtaBanner lang={lang} dict={{ ...dict, cta: { title: t.ctaTitle, text: t.ctaText, button: t.ctaButton } }} />
    </>
  );
}

async function MediaKit({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const settings = await getSettings();
  return (
    <div className="flex flex-wrap gap-3">
      <Link href={`/${lang}/contact?topic=sponsorship`} className="btn-race">
        {dict.partners.ctaButton} <Arrow />
      </Link>
      {settings.media_kit_url && (
        <a href={settings.media_kit_url} target="_blank" rel="noopener noreferrer" className="btn-line">
          ⬇ {dict.partners.mediaKit}
        </a>
      )}
    </div>
  );
}

const compact = (n: number, lang: Locale) => new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** Reach figures: the ones the team enters in the settings, plus page views and team stats from the database. */
async function Reach({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.partners;
  const [settings, views, team] = await Promise.all([getSettings(), load("stats-views", getMonthlyViews, 0), load("stats", getTeamStats, null)]);
  const custom = settings.partner_stats
    .split(/\r?\n/)
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter((p) => p.length === 3 && p.every(Boolean))
    .map(([value, tr, en]) => ({ value, label: lang === "tr" ? tr : en, count: null as number | null }));
  const auto = [
    // Only meaningful numbers: a new site shows nothing rather than a handful of views.
    ...(views >= 500 ? [{ value: compact(views, lang), label: t.reachViews, count: null }] : []),
    ...(team?.races ? [{ value: "", label: dict.stats.races, count: team.races }] : []),
    ...(team?.podiums ? [{ value: "", label: dict.stats.podiums, count: team.podiums }] : []),
  ];
  const items = [...custom, ...auto].slice(0, 6);
  if (items.length < 2) return null;
  return (
    <section data-scroll className="relative isolate overflow-hidden border-y border-white/[0.06] bg-carbon-900 py-20">
      <SpeedLines count={4} />
      <div className="container-page">
        <p className="eyebrow" data-reveal>
          {t.reachTitle}
        </p>
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-10 lg:grid-cols-3">
          {items.map((it, i) => (
            <div key={it.label} data-reveal style={delay(i)} className="border-l-2 border-brand-600 pl-4 sm:pl-6">
              <dd className="display text-5xl sm:text-7xl">{it.count !== null ? <CountUp value={it.count} /> : it.value}</dd>
              <dt className="mt-2 text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">{it.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// Packages plus the custom-package card, laid out so the last row is never a lone card.
const COLS: Record<number, string> = { 1: "", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-3" };

async function Packages({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.partners;
  const list = await load("packages", () => getPackages(lang), [] as PublicPackage[]);
  const contact = (name?: string) => `/${lang}/contact?topic=sponsorship${name ? `&package=${encodeURIComponent(name)}` : ""}`;
  return (
    <div className={`mt-12 grid gap-6 sm:grid-cols-2 ${COLS[Math.min(list.length + 1, 5)]}`}>
      {list.map((p, i) => (
        <article
          key={p.id}
          data-reveal
          style={delay(i)}
          className={`relative flex flex-col p-7 ring-1 transition duration-300 hover:-translate-y-1 ${
            p.is_featured ? "force-dark bg-carbon-900 text-white ring-2 ring-brand-600 lg:-my-3 lg:py-10" : "bg-carbon-900/60 ring-white/10 hover:ring-white/25"
          }`}
        >
          {p.is_featured && (
            <span className="absolute -top-3 left-7 bg-brand-600 px-3 py-1 text-[11px] font-bold tracking-[0.2em] text-snow uppercase">★ {t.featured}</span>
          )}
          <h3 className="display text-4xl">{p.name}</h3>
          <p className={`mt-3 font-display text-xl font-bold italic ${p.price ? "text-white" : "text-white/55"}`}>{p.price || t.quote}</p>
          <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
            {p.benefits.map((b) => (
              <li key={b} className="flex gap-3 text-white/75">
                <span className="mt-1.5 size-2 shrink-0 rotate-45 bg-brand-600" aria-hidden />
                {b}
              </li>
            ))}
          </ul>
          <Link href={contact(p.name)} className={`mt-8 ${p.is_featured ? "btn-race" : "btn-line"} self-start`}>
            {t.choose} <Arrow />
          </Link>
        </article>
      ))}
      <article data-reveal style={delay(list.length)} className="relative flex flex-col justify-between overflow-hidden border border-dashed border-white/20 p-7">
        <div className="checker absolute inset-x-0 top-0 h-2 text-white/10" aria-hidden />
        <div>
          <h3 className="display text-4xl">{t.customTitle}</h3>
          <p className="mt-4 text-white/60">{t.customText}</p>
        </div>
        <Link href={contact()} className="btn-line mt-8 self-start">
          {t.customButton} <Arrow />
        </Link>
      </article>
    </div>
  );
}

async function CurrentSponsors({ dict }: { dict: Dictionary }) {
  const t = dict.partners;
  const sponsors = await load("sponsors", getSponsors, []);
  if (sponsors.length === 0) return null;
  return (
    <section className="border-t border-white/[0.06] bg-ink py-20">
      <div className="container-page">
        <h2 className="display text-5xl" data-reveal>
          {t.currentTitle}
        </h2>
        <div className="mt-12 space-y-12">
          {SPONSOR_TIERS.map((tier) => {
            const list = sponsors.filter((s) => s.tier === tier);
            if (!list.length) return null;
            return (
              <div key={tier}>
                <p className="eyebrow">{t.tiers[tier]}</p>
                <ul className={`mt-6 grid gap-3 ${tier === "title" ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
                  {list.map((s, i) => {
                    const logo = mediaImage(s.logo_id, 384);
                    const inner = logo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- logos of unknown aspect ratio
                      <img src={logo.src} srcSet={logo.srcSet} sizes="192px" alt={s.name} loading="lazy" className={`${tier === "title" ? "max-h-20" : "max-h-12"} w-auto max-w-48 object-contain opacity-60 brightness-0 transition duration-300 group-hover:opacity-100 dark:invert`} />
                    ) : (
                      <span className="display text-2xl text-white/70">{s.name}</span>
                    );
                    return (
                      <li key={s.id} data-reveal style={delay(i)} className={`group grid place-items-center bg-carbon-900/40 p-8 ring-1 ring-white/[0.08] transition hover:ring-white/20 ${tier === "title" ? "min-h-44" : "min-h-32"}`}>
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noopener noreferrer sponsored" aria-label={s.name} className="grid place-items-center">
                            {inner}
                          </a>
                        ) : (
                          inner
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

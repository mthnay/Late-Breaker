import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GossipGate } from "@/components/corner";
import { F1Nav } from "@/components/f1";
import { PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getGossip } from "@/lib/corner";
import { load } from "@/lib/load";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/f1/gossip">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  // Rumours stay out of search results.
  return { title: dict.gossip.title, robots: { index: false, follow: false } };
}

export default async function F1GossipPage({
  params,
}: PageProps<"/[lang]/f1/gossip">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.gossip.eyebrow} title={dict.gossip.title} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="gossip" />
      <div className="container-page py-12">
        <GossipGate labels={dict.gossip} backHref={`/${lang}/f1`}>
          <Suspense
            fallback={
              <div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />
            }
          >
            <Items lang={lang} dict={dict} />
          </Suspense>
        </GossipGate>
      </div>
    </>
  );
}

const day = (lang: Locale, d: string) =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${d}T12:00:00Z`));

async function Items({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.gossip;
  const items = await load("f1 gossip", () => getGossip(lang), []);
  if (items.length === 0)
    return (
      <p data-gossip-list className="text-white/60">
        {t.empty}
      </p>
    );
  return (
    <ul data-gossip-list className="mx-auto max-w-3xl space-y-6">
      {items.map((g) => (
        <li
          key={g.id}
          className="border border-white/[0.08] bg-white/[0.03] p-6"
        >
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="bg-amber-400/15 px-2 py-0.5 font-semibold tracking-wide text-amber-300 uppercase">
              {t.unconfirmed}
            </span>
            <time dateTime={g.date} className="text-white/50">
              {day(lang, g.date)}
            </time>
          </div>
          <h2 className="mt-3 text-xl font-semibold text-white">{g.title}</h2>
          {g.body && (
            <p className="mt-2 leading-7 whitespace-pre-line text-white/75">
              {g.body}
            </p>
          )}
          {g.source && (
            <p className="mt-4 text-sm text-white/50">
              {t.source}:{" "}
              <a
                href={g.source.url}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="underline underline-offset-4 hover:text-white"
              >
                {g.source.name}
              </a>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

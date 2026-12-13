import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { F1Nav } from "@/components/f1";
import { PaperKid } from "@/components/paper";
import { PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { getPapers } from "@/lib/paper";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/f1/paper">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.paper.title,
    description: dict.paper.subtitle,
    alternates: alternatesFor(lang, "/f1/paper"),
  };
}

export default async function F1PaperPage({
  params,
  searchParams,
}: PageProps<"/[lang]/f1/paper">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero
        eyebrow="Formula 1"
        title={dict.paper.title}
        subtitle={dict.paper.subtitle}
      />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="paper" />
      <div className="container-page py-12">
        <Suspense
          fallback={
            <div
              className="h-[36rem] animate-pulse bg-white/[0.04]"
              aria-hidden
            />
          }
        >
          <Issue lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

const day = (lang: Locale, d: string) =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${d}T12:00:00Z`));
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

async function Issue({
  lang,
  dict,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  searchParams: PageProps<"/[lang]/f1/paper">["searchParams"];
}) {
  const t = dict.paper;
  const papers = await load("weekly paper", () => getPapers(lang), []);
  if (papers.length === 0) {
    return (
      <div className="grid items-center gap-10 sm:grid-cols-[auto_1fr]">
        <PaperKid imageId={null} shout={t.shout} />
        <p className="text-lg text-white/60">{t.empty}</p>
      </div>
    );
  }
  const wanted = Number((await searchParams).issue);
  const index = Math.max(
    0,
    papers.findIndex((p) => p.id === wanted),
  );
  const paper = papers[index];
  // Issues are numbered from the first one.
  const number = papers.length - index;
  const kidImage =
    paper.imageId ?? papers.find((p) => p.imageId)?.imageId ?? null;
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_16rem]">
      <article
        data-paper
        className="paper-sheet relative px-5 py-8 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8)] sm:px-10 sm:py-10"
      >
        <header className="border-b-4 border-double border-black/80 pb-4 text-center">
          <p className="text-4xl font-black tracking-tight uppercase sm:text-6xl">
            {t.masthead}
          </p>
          <p className="mt-3 flex justify-between border-t border-black/40 pt-2 text-xs tracking-widest uppercase">
            <span>{fill(t.issue, { n: number })}</span>
            <span>{fill(t.week, { date: day(lang, paper.weekOf) })}</span>
          </p>
        </header>
        <h1 className="mt-8 text-center text-3xl leading-tight font-black sm:text-5xl">
          {paper.title}
        </h1>
        {paper.lead && (
          <p className="mx-auto mt-5 max-w-3xl text-center text-lg leading-8 italic">
            {paper.lead}
          </p>
        )}
        {paper.stories.length > 0 && (
          <div className="mt-10 gap-10 border-t border-black/30 pt-8 sm:columns-2 lg:columns-3 [&>*]:break-inside-avoid">
            {paper.stories.map((s, i) => (
              <section key={i} className="mb-8">
                <h2 className="text-xl leading-snug font-bold">{s.title}</h2>
                {s.text && (
                  <p className="mt-2 text-[15px] leading-7 first-letter:float-left first-letter:mr-1 first-letter:text-4xl first-letter:leading-none first-letter:font-black">
                    {s.text}
                  </p>
                )}
              </section>
            ))}
          </div>
        )}
      </article>
      <aside className="space-y-10">
        <PaperKid imageId={kidImage} shout={t.shout} />
        {papers.length > 1 && (
          <nav aria-labelledby="paper-archive">
            <h2
              id="paper-archive"
              className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase"
            >
              {t.archive}
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              {papers.map((p, i) => (
                <li key={p.id}>
                  <Link
                    href={
                      i === 0
                        ? `/${lang}/f1/paper`
                        : `/${lang}/f1/paper?issue=${p.id}`
                    }
                    aria-current={p.id === paper.id ? "page" : undefined}
                    className="block border-l-2 border-white/10 py-1 pl-3 text-white/60 hover:border-white/40 hover:text-white aria-[current=page]:border-brand-600 aria-[current=page]:text-white"
                  >
                    <span className="block text-xs text-white/40">
                      {fill(t.week, { date: day(lang, p.weekOf) })}
                    </span>
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </aside>
    </div>
  );
}

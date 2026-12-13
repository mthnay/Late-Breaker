import { AdSlot } from "@/components/ads";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, NewsCard, PageHero } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { POST_CATEGORIES, getPosts, isPostCategory } from "@/lib/posts";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/news">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.news.title, description: dict.news.subtitle, alternates: alternatesFor(lang, "/news") };
}

export default async function NewsPage({ params, searchParams }: PageProps<"/[lang]/news">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.home.newsEyebrow} title={dict.news.title} subtitle={dict.news.subtitle} />
      <section className="container-page py-16">
        <Suspense fallback={<div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <NewsList lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
        <AdSlot placement="news_list" lang={lang} dict={dict} className="mt-16" />
      </section>
    </>
  );
}

async function NewsList({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const c = (await searchParams).c;
  const category = isPostCategory(c) ? c : undefined;
  const all = await load("news", () => getPosts(lang), []);
  const posts = category ? all.filter((p) => p.category === category) : all;
  const used = new Set(all.map((p) => p.category));

  return (
    <>
      {used.size > 1 && (
        <nav className="mb-12 flex flex-wrap gap-2">
          {(["all", ...POST_CATEGORIES.filter((x) => used.has(x))] as const).map((f) => {
            const active = (f === "all" && !category) || f === category;
            return (
              <Link
                key={f}
                href={f === "all" ? `/${lang}/news` : `/${lang}/news?c=${f}`}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className="px-5 py-2 font-display text-sm font-bold tracking-[0.15em] uppercase italic ring-1 ring-white/15 transition hover:ring-white/40 aria-[current=page]:bg-brand-600 aria-[current=page]:text-snow aria-[current=page]:ring-brand-600"
              >
                {dict.categories[f]}
              </Link>
            );
          })}
        </nav>
      )}
      {posts.length === 0 ? (
        <EmptyState>{dict.news.empty}</EmptyState>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p, i) => (
            <NewsCard key={p.slug} post={p} lang={lang} dict={dict} index={i % 6} large={i === 0 && posts.length > 3} />
          ))}
        </div>
      )}
    </>
  );
}

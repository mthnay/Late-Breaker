import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewsCard, Paragraphs, SpeedLines } from "@/components/race";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { mediaUrl } from "@/lib/media";
import { getPosts } from "@/lib/posts";
import { formatDay } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/[lang]/news/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const post = (await getPosts(lang).catch(() => [])).find((p) => p.slug === slug);
  if (!post) return {};
  const img = mediaUrl(post.image_id);
  return {
    title: post.title,
    description: post.excerpt,
    alternates: alternatesFor(lang, `/news/${slug}`),
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: new Date(post.published_at).toISOString(),
      ...(img ? { images: [img] } : {}),
    },
  };
}

export default async function PostPage({ params }: PageProps<"/[lang]/news/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, posts] = await Promise.all([getDictionary(lang), getPosts(lang)]);
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();
  const img = mediaUrl(post.image_id);
  const more = posts.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <>
      <article>
        <header className="relative isolate overflow-hidden bg-carbon-950 pt-36 pb-12 sm:pt-44">
          <div className="carbon absolute inset-0 -z-10" aria-hidden />
          <SpeedLines />
          <div className="container-page max-w-5xl">
            <Link href={`/${lang}/news`} className="text-sm text-white/50 hover:text-white">
              ← {dict.news.back}
            </Link>
            <p className="mt-8 flex flex-wrap items-center gap-3 text-xs font-bold tracking-[0.2em] uppercase">
              <span className="bg-brand-600 px-2.5 py-1 text-snow">{dict.categories[post.category]}</span>
              <time dateTime={new Date(post.published_at).toISOString()} className="text-white/50">
                {formatDay(post.published_at, lang)}
              </time>
            </p>
            <h1 className="display mt-5 animate-rise text-5xl text-balance sm:text-7xl">{post.title}</h1>
            <p className="mt-6 max-w-3xl text-xl leading-8 text-white/70">{post.excerpt}</p>
          </div>
        </header>
        {img && (
          <div className="container-page max-w-6xl">
            <div className="relative -mt-2 aspect-[16/9] overflow-hidden" data-reveal="zoom">
              <Image src={img} alt={post.title} fill unoptimized priority sizes="(min-width: 1280px) 1152px, 100vw" className="object-cover" />
            </div>
          </div>
        )}
        <div className="container-page max-w-3xl py-16">
          <Paragraphs text={post.body} />
        </div>
      </article>

      {more.length > 0 && (
        <section className="border-t border-white/[0.06] bg-carbon-950 py-20">
          <div className="container-page">
            <h2 className="display text-5xl">{dict.news.more}</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {more.map((p, i) => (
                <NewsCard key={p.slug} post={p} lang={lang} dict={dict} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

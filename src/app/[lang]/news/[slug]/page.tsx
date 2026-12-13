import { AdSlot } from "@/components/ads";
import { RichText } from "@/components/RichText";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { NewsCard, SpeedLines } from "@/components/race";
import { Breadcrumbs } from "@/components/weekend";
import { ShareBar, VideoFacade } from "@/components/weekend-client";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { mediaUrl } from "@/lib/media";
import { getPosts } from "@/lib/posts";
import { site } from "@/lib/site";
import { parseVideo } from "@/lib/video";
import { formatDay } from "@/lib/time";
import { load } from "@/lib/load";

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
  const [dict, posts] = await Promise.all([getDictionary(lang), load("news", () => getPosts(lang), [])]);
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();
  const img = mediaUrl(post.image_id);
  const more = posts.filter((p) => p.slug !== slug).slice(0, 3);
  const video = post.video_url ? parseVideo(post.video_url) : null;
  const url = `${site.url}/${lang}/news/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.excerpt,
    datePublished: new Date(post.published_at).toISOString(),
    mainEntityOfPage: url,
    ...(img ? { image: [`${site.url}${img}`] } : {}),
    publisher: { "@type": "Organization", name: site.name, url: site.url },
  };

  return (
    <>
      <article>
        <header className="relative isolate overflow-hidden bg-carbon-950 pt-36 pb-12 sm:pt-44">
          <div className="carbon absolute inset-0 -z-10" aria-hidden />
          <SpeedLines />
          <div className="container-page max-w-5xl">
            <Breadcrumbs lang={lang} dict={dict} items={[{ label: dict.nav.news, href: `/${lang}/news` }, { label: post.title }]} />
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
        {video ? (
          <div className="container-page max-w-6xl" data-reveal="zoom">
            <VideoFacade embed={video.embed} thumb={video.thumb} fallback={img} title={post.title} playLabel={dict.news.play} />
          </div>
        ) : img && (
          <div className="container-page max-w-6xl">
            <div className="relative -mt-2 aspect-[16/9] overflow-hidden" data-reveal="clip">
              <Image src={img} alt={post.title} fill priority sizes="(min-width: 1280px) 1152px, 100vw" className="object-cover" />
            </div>
          </div>
        )}
        <div className="container-page max-w-3xl py-16">
          <RichText text={post.body} />
          <AdSlot placement="article" lang={lang} dict={dict} className="mt-14" />
          <div className="mt-14 border-t border-white/10 pt-8">
            <ShareBar url={url} title={post.title} labels={dict.share} />
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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

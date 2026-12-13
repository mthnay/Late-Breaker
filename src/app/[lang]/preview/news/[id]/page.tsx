import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RichText } from "@/components/RichText";
import { SpeedLines } from "@/components/race";
import { VideoFacade } from "@/components/weekend-client";
import { StatusBadge } from "@/components/admin/news-ui";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getAdmin } from "@/lib/auth";
import { getEditorialPost } from "@/lib/editorial";
import { mediaUrl } from "@/lib/media";
import { formatDay } from "@/lib/time";
import { parseVideo } from "@/lib/video";

export const metadata: Metadata = { title: "Önizleme", robots: { index: false, follow: false } };

/** How a post (also a draft) will look on the site. Only for signed-in admins and editors. */
export default function PreviewPage({ params }: PageProps<"/[lang]/preview/news/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-carbon-950" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: PageProps<"/[lang]/preview/news/[id]">["params"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !(await getAdmin())) notFound();
  const post = /^\d+$/.test(id) ? await getEditorialPost(Number(id)) : null;
  if (!post) notFound();
  const dict = await getDictionary(lang);
  const title = (lang === "en" && post.title_en) || post.title_tr;
  const excerpt = (lang === "en" && post.excerpt_en) || post.excerpt_tr;
  const body = (lang === "en" && post.body_en) || post.body_tr;
  const img = mediaUrl(post.image_id);
  const video = post.video_url ? parseVideo(post.video_url) : null;
  const fallbackLang = lang === "en" && !post.title_en;

  return (
    <article>
      <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        <p className="flex flex-wrap items-center gap-3 rounded-full bg-[#111318] px-4 py-2 text-sm text-[#fff] shadow-xl ring-1 ring-[#ffffff33]">
          <b>Önizleme</b>
          <StatusBadge status={post.status} publishedAt={post.published_at} />
          {fallbackLang && <span className="text-[#fcd34d]">İngilizce metin yok, Türkçesi gösteriliyor</span>}
          <a href={`/admin/news/${post.id}`} className="font-medium text-[#ff6b5e] hover:underline">
            Düzenlemeye dön
          </a>
        </p>
      </div>
      <header className="relative isolate overflow-hidden bg-carbon-950 pt-36 pb-12 sm:pt-44">
        <div className="carbon absolute inset-0 -z-10" aria-hidden />
        <SpeedLines />
        <div className="container-page max-w-5xl">
          <p className="mt-8 flex flex-wrap items-center gap-3 text-xs font-bold tracking-[0.2em] uppercase">
            <span className="bg-brand-600 px-2.5 py-1 text-snow">{dict.categories[post.category]}</span>
            <time dateTime={new Date(post.published_at).toISOString()} className="text-white/50">
              {formatDay(post.published_at, lang)}
            </time>
          </p>
          <h1 className="display mt-5 text-5xl text-balance sm:text-7xl">{title}</h1>
          <p className="mt-6 max-w-3xl text-xl leading-8 text-white/70">{excerpt}</p>
        </div>
      </header>
      {video ? (
        <div className="container-page max-w-6xl">
          <VideoFacade embed={video.embed} thumb={video.thumb} fallback={img} title={title} playLabel={dict.news.play} />
        </div>
      ) : (
        img && (
          <div className="container-page max-w-6xl">
            <div className="relative -mt-2 aspect-[16/9] overflow-hidden">
              <Image src={img} alt={title} fill sizes="(min-width: 1280px) 1152px, 100vw" className="object-cover" />
            </div>
          </div>
        )
      )}
      <div className="container-page max-w-3xl py-16 pb-28">
        <RichText text={body} />
      </div>
    </article>
  );
}

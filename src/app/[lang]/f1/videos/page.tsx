import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClickToPlay } from "@/components/corner";
import { F1Nav } from "@/components/f1";
import { PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getVideos } from "@/lib/corner";
import { load } from "@/lib/load";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/f1/videos">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.videos.title,
    description: dict.videos.subtitle,
    alternates: alternatesFor(lang, "/f1/videos"),
  };
}

export default async function F1VideosPage({
  params,
}: PageProps<"/[lang]/f1/videos">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero
        eyebrow="Formula 1"
        title={dict.videos.title}
        subtitle={dict.videos.subtitle}
      />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="videos" />
      <div className="container-page py-12">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />
          }
        >
          <Grid lang={lang} dict={dict} />
        </Suspense>
      </div>
    </>
  );
}

const day = (lang: Locale, d: string) =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${d}T12:00:00Z`));

async function Grid({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const videos = await load("f1 videos", () => getVideos(lang), []);
  if (videos.length === 0)
    return <p className="text-white/60">{dict.videos.empty}</p>;
  const wide = videos.filter((v) => !v.video.vertical);
  const tall = videos.filter((v) => v.video.vertical);
  return (
    <div className="space-y-16">
      {wide.length > 0 && (
        <ul className="grid gap-8 md:grid-cols-2">
          {wide.map((v) => (
            <li key={v.id} data-video>
              <ClickToPlay
                video={v.video}
                url={v.url}
                title={v.title}
                labels={dict.videos}
              />
              <h2 className="mt-3 font-semibold text-white">{v.title}</h2>
              <p className="text-xs text-white/50">{day(lang, v.date)}</p>
            </li>
          ))}
        </ul>
      )}
      {tall.length > 0 && (
        <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {tall.map((v) => (
            <li key={v.id} data-video>
              <ClickToPlay
                video={v.video}
                url={v.url}
                title={v.title}
                labels={dict.videos}
              />
              <h2 className="mt-3 text-sm font-semibold text-white">
                {v.title}
              </h2>
              <p className="text-xs text-white/50">{day(lang, v.date)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

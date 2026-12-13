import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlbumCard, toLightbox } from "@/components/gallery";
import Lightbox from "@/components/Lightbox";
import { Breadcrumbs } from "@/components/weekend";
import { ShareBar } from "@/components/weekend-client";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getAlbum, getAlbums } from "@/lib/gallery";
import { mediaUrl } from "@/lib/media";
import { site } from "@/lib/site";
import { formatDay } from "@/lib/time";
import { Arrow } from "@/components/icons";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/gallery/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const found = await getAlbum(lang, slug).catch(() => null);
  if (!found) return {};
  const img = found.album.cover ? mediaUrl(found.album.cover.media_id) : null;
  return {
    title: found.album.title,
    description: found.album.description || undefined,
    alternates: alternatesFor(lang, `/gallery/${slug}`),
    openGraph: { title: found.album.title, ...(img ? { images: [img] } : {}) },
  };
}

export default async function AlbumPage({ params }: PageProps<"/[lang]/gallery/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, found, all] = await Promise.all([
    getDictionary(lang),
    load("album", () => getAlbum(lang, slug), null),
    load("albums", () => getAlbums(lang), []),
  ]);
  if (!found) notFound();
  const { album, photos } = found;
  const t = dict.gallery;
  const others = all.filter((a) => a.id !== album.id).slice(0, 3);
  const url = `${site.url}/${lang}/gallery/${album.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: album.title,
    url,
    datePublished: album.taken_on,
    ...(album.description ? { description: album.description } : {}),
    image: photos.slice(0, 20).map((p) => `${site.url}${mediaUrl(p.media_id)}`),
  };

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-white/[0.06] bg-carbon-950 pt-32 pb-12 sm:pt-40">
        <div className="carbon absolute inset-0 -z-10 opacity-70" aria-hidden />
        <div className="container-page">
          <Breadcrumbs lang={lang} dict={dict} items={[{ label: dict.nav.gallery, href: `/${lang}/gallery` }, { label: album.title }]} />
          <h1 className="display mt-6 animate-rise text-5xl sm:text-7xl">{album.title}</h1>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold tracking-[0.14em] text-white/55 uppercase">
            <span>{formatDay(`${album.taken_on}T12:00:00Z`, lang)}</span>
            <span>
              {photos.length} {t.photos}
            </span>
            {album.event_slug && (
              <Link href={`/${lang}/calendar/${album.event_slug}`} className="text-brand-400 hover:text-white">
                {t.event}: {album.event_title} <Arrow />
              </Link>
            )}
          </p>
          {album.description && <p className="mt-5 max-w-3xl text-lg text-white/70">{album.description}</p>}
        </div>
      </section>

      <section className="container-page py-12">
        <Lightbox photos={toLightbox(photos)} labels={t} alt={album.title} />
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-white/[0.07] pt-6">
          <p className="text-sm text-white/45">{album.credit && `${t.credit}: ${album.credit}`}</p>
          <ShareBar url={url} title={album.title} labels={dict.share} />
        </div>
      </section>

      {others.length > 0 && (
        <section className="container-page pb-20">
          <h2 className="display mb-8 text-4xl">{t.other}</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {others.map((a, i) => (
              <AlbumCard key={a.id} album={a} lang={lang} dict={dict} index={i} />
            ))}
          </ul>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

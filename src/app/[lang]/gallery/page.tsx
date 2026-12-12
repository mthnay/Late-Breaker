import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlbumCard } from "@/components/gallery";
import { EmptyState, PageHero } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getAlbums } from "@/lib/gallery";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/gallery">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.gallery.title, description: dict.gallery.subtitle, alternates: alternatesFor(lang, "/gallery") };
}

export default async function GalleryPage({ params }: PageProps<"/[lang]/gallery">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.gallery.eyebrow} title={dict.gallery.title} subtitle={dict.gallery.subtitle} />
      <section className="container-page py-16">
        <Suspense fallback={<div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Albums lang={lang} dict={dict} />
        </Suspense>
      </section>
    </>
  );
}

async function Albums({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const albums = await load("albums", () => getAlbums(lang), []);
  if (albums.length === 0) return <EmptyState>{dict.gallery.empty}</EmptyState>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {albums.map((a, i) => (
        <AlbumCard key={a.id} album={a} lang={lang} dict={dict} index={i} large={i === 0 && albums.length > 2} />
      ))}
    </ul>
  );
}

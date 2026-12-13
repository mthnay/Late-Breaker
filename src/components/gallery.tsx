import Link from "next/link";
import type { CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { PublicAlbum, PublicPhoto } from "@/lib/gallery";
import { mediaImage, mediaUrl } from "@/lib/media";
import { formatDay } from "@/lib/time";
import type { LightboxPhoto } from "./Lightbox";
import { Arrow } from "./icons";

export const toLightbox = (photos: PublicPhoto[]): LightboxPhoto[] =>
  photos.map((p) => ({ id: p.id, full: `${mediaUrl(p.media_id)}?w=1920`, thumb: `${mediaUrl(p.thumb_id ?? p.media_id)}?w=640`, width: p.width, height: p.height, caption: p.caption }));

export function AlbumCard({ album, lang, dict, index = 0, large = false }: { album: PublicAlbum; lang: Locale; dict: Dictionary; index?: number; large?: boolean }) {
  const big = album.cover ? (large ? mediaImage(album.cover.media_id) : mediaImage(album.cover.thumb_id ?? album.cover.media_id, 828)) : null;
  return (
    <li data-reveal="clip" style={{ "--delay": `${Math.min(index, 6) * 70}ms` } as CSSProperties} className={`group relative isolate overflow-hidden bg-carbon-900 ${large ? "sm:col-span-2 sm:row-span-2" : ""}`}>
      <div className={`relative ${large ? "aspect-[4/3] sm:aspect-auto sm:h-full sm:min-h-[28rem]" : "aspect-[4/3]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- stored images */}
        {big && <img src={big.src} srcSet={big.srcSet} sizes={large ? "(min-width: 640px) 66vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-700 group-hover:scale-105" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="force-dark absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
          <p className="text-[11px] font-bold tracking-[0.2em] text-white/70 uppercase">
            {formatDay(`${album.taken_on}T12:00:00Z`, lang)} · {album.photo_count} {dict.gallery.photos}
          </p>
          <h3 className={`display mt-2 ${large ? "text-4xl sm:text-5xl" : "text-2xl"}`}>
            <Link href={`/${lang}/gallery/${album.slug}`} className="after:absolute after:inset-0">
              {album.title}
            </Link>
          </h3>
        </div>
        <span className="absolute top-4 right-4 grid size-10 place-items-center bg-brand-600 text-snow opacity-0 transition group-hover:opacity-100" aria-hidden>
          <Arrow dir="external" className="size-4" />
        </span>
      </div>
    </li>
  );
}

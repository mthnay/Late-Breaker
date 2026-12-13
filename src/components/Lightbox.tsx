"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Arrow, CloseIcon } from "./icons";

export type LightboxPhoto = { id: number; full: string; thumb: string; width: number; height: number; caption: string };
type Labels = { open: string; close: string; prev: string; next: string };

/** Masonry photo grid; a click opens a full-screen viewer with keyboard and swipe navigation. */
export default function Lightbox({ photos, labels, alt, limit }: { photos: LightboxPhoto[]; labels: Labels; alt: string; limit?: number }) {
  const [index, setIndex] = useState<number | null>(null);
  // Which way the photos move ("open", "next", "prev"), and whether the viewer is fading out.
  const [dir, setDir] = useState<"open" | "next" | "prev">("open");
  const [closing, setClosing] = useState(false);
  const shown = limit ? photos.slice(0, limit) : photos;
  const close = useCallback(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setIndex(null);
    setClosing(true);
    setTimeout(() => {
      setIndex(null);
      setClosing(false);
    }, 200);
  }, []);
  const step = useCallback(
    (d: number) => {
      setDir(d > 0 ? "next" : "prev");
      setIndex((i) => (i === null ? i : (i + d + photos.length) % photos.length));
    },
    [photos.length],
  );
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const touch = useRef<number | null>(null);

  const open = index !== null;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    const returnTo = opener.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      returnTo?.focus();
    };
  }, [open, close, step]);

  const current = index !== null ? photos[index] : null;

  return (
    <>
      <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>li]:mb-3">
        {shown.map((p, i) => (
          <li key={p.id} className="break-inside-avoid" data-reveal style={{ "--delay": `${Math.min(i, 8) * 40}ms` } as CSSProperties}>
            <button
              type="button"
              onClick={(e) => {
                opener.current = e.currentTarget;
                setDir("open");
                setIndex(i);
              }}
              className="group relative block w-full overflow-hidden bg-carbon-800 outline-offset-2"
              style={p.width && p.height ? { aspectRatio: `${p.width} / ${p.height}` } : undefined}
              aria-label={`${labels.open}: ${p.caption || `${alt} ${i + 1}`}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- stored thumbnails, sized by the grid */}
              <img src={p.thumb} alt="" loading="lazy" decoding="async" className="size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent opacity-0 transition group-hover:opacity-100" aria-hidden />
              {p.caption && (
                <span className="absolute inset-x-0 bottom-0 translate-y-2 p-3 text-left text-sm font-semibold text-snow opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                  {p.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {current && index !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || alt}
          data-closing={closing ? "" : undefined}
          className="lightbox force-dark fixed inset-0 z-[100] flex flex-col bg-black/95 text-white backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && close()}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="flex items-center justify-between gap-4 p-4 text-sm">
            <span className="font-display font-bold tracking-[0.16em] text-white/60 tabular-nums italic">
              {index + 1} / {photos.length}
            </span>
            <button ref={closeRef} type="button" onClick={close} className="grid size-11 place-items-center text-white/80 ring-1 ring-white/20 transition hover:bg-white hover:text-black" aria-label={labels.close}>
              <CloseIcon />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" onClick={(e) => e.target === e.currentTarget && close()}>
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size stored photo */}
            <img key={current.id} src={current.full} alt={current.caption || `${alt} ${index + 1}`} data-dir={dir} className="lightbox-img max-h-full max-w-full object-contain" />
            {photos.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={labels.prev} className="absolute top-1/2 left-2 hidden size-12 -translate-y-1/2 place-items-center ring-1 ring-white/20 transition hover:bg-white hover:text-black sm:grid">
                  <Arrow dir="left" className="size-5" />
                </button>
                <button type="button" onClick={() => step(1)} aria-label={labels.next} className="absolute top-1/2 right-2 hidden size-12 -translate-y-1/2 place-items-center ring-1 ring-white/20 transition hover:bg-white hover:text-black sm:grid">
                  <Arrow className="size-5" />
                </button>
              </>
            )}
          </div>
          <p className="min-h-14 p-4 text-center text-white/75">{current.caption}</p>
          {/* Warm the cache for the neighbours. */}
          <link rel="prefetch" as="image" href={photos[(index + 1) % photos.length].full} />
        </div>
      )}
    </>
  );
}

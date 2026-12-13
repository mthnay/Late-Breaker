"use client";

import { useEffect, useRef } from "react";
import type { PublicAd } from "@/lib/ads";

/**
 * One banner. Counts a view once half of it has been on screen for a second (no cookies, no ids),
 * and links through /api/ad/<id>, which counts the click and forwards to the advertiser.
 */
export function AdBanner({ ad, label }: { ad: PublicAd; label: string }) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer = setTimeout(() => {
            io.disconnect();
            const url = `/api/ad/${ad.id}`;
            if (!navigator.sendBeacon?.(url)) fetch(url, { method: "POST", keepalive: true }).catch(() => {});
          }, 1000);
        } else clearTimeout(timer);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [ad.id]);

  return (
    <aside aria-label={label} className="mx-auto w-full max-w-6xl">
      <p className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-white/40 uppercase">{label}</p>
      <a
        ref={ref}
        href={`/api/ad/${ad.id}`}
        target="_blank"
        rel="sponsored noopener"
        className="group block overflow-hidden ring-1 ring-white/10 transition hover:ring-white/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
      >
        <picture>
          {ad.mobile && <source media="(max-width: 639px)" srcSet={ad.mobile.srcSet} sizes="100vw" />}
          <img
            src={ad.desktop.src}
            srcSet={ad.desktop.srcSet}
            sizes="(min-width: 1152px) 1152px, 100vw"
            alt={ad.alt}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full transition duration-500 group-hover:scale-[1.01]"
          />
        </picture>
      </a>
    </aside>
  );
}

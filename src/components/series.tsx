import Link from "next/link";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { getSeries } from "@/lib/series";

/**
 * One-tap switching between series (and the Turkish athletes page), like a league bar on a sports site.
 * Series that are not built yet are shown with a "soon" tag and lead to their coming-soon page.
 */
export function SeriesSwitcher(props: { lang: Locale; dict: Dictionary; active: string }) {
  return (
    <Suspense fallback={<div className="h-[49px] border-b border-white/[0.06] bg-black/40" aria-hidden />}>
      <SeriesBar {...props} />
    </Suspense>
  );
}

async function SeriesBar({ lang, dict, active }: { lang: Locale; dict: Dictionary; active: string }) {
  const t = dict.series;
  const series = await load("series", getSeries, []);
  const items = [
    ...series.map((s) => ({ key: s.slug, label: s.short, title: s.name[lang], href: `/${lang}${s.live ?? `/series/${s.slug}`}`, color: s.color, soon: !s.live })),
    { key: "turkiye", label: t.turkishShort, title: dict.turkish.title, href: `/${lang}/turkiye`, color: "#e30a17", soon: false },
  ];
  return (
    <nav aria-label={t.nav} className="border-b border-white/[0.06] bg-black/40">
      <div className="container-page flex items-center gap-2 overflow-x-auto py-2.5 [scrollbar-width:none]">
        <Link href={`/${lang}/series`} className="mr-1 shrink-0 text-[10px] font-bold tracking-[0.22em] text-white/35 uppercase hover:text-white">
          {t.nav}
        </Link>
        {items.map((i) => (
          <Link
            key={i.key}
            href={i.href}
            title={i.title}
            aria-current={active === i.key ? "page" : undefined}
            className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs font-bold tracking-wide whitespace-nowrap text-white/65 transition hover:border-white/30 hover:text-white aria-[current=page]:border-white/40 aria-[current=page]:bg-white/10 aria-[current=page]:text-white"
          >
            <span className="size-2 rounded-full" style={{ background: i.color }} aria-hidden />
            <span lang={i.key === "turkiye" ? undefined : "en"}>{i.label}</span>
            {i.soon && <span className="rounded-sm bg-white/10 px-1.5 py-px text-[9px] tracking-[0.14em] text-white/50 uppercase">{t.soon}</span>}
          </Link>
        ))}
      </div>
    </nav>
  );
}

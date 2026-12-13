import Link from "next/link";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { adFor, type AdPlacement } from "@/lib/ads";
import { load } from "@/lib/load";
import { AdBanner } from "./ad-banner";

/**
 * An ad place: the booked ad for today, or else an invitation to advertise ("Your ad could be here").
 * Streams in on its own, so it never holds the page back.
 */
export function AdSlot({ placement, lang, dict, className = "" }: { placement: AdPlacement; lang: Locale; dict: Dictionary; className?: string }) {
  return (
    <Suspense fallback={null}>
      <Slot placement={placement} lang={lang} dict={dict} className={className} />
    </Suspense>
  );
}

async function Slot({ placement, lang, dict, className }: { placement: AdPlacement; lang: Locale; dict: Dictionary; className: string }) {
  const ad = await load("ads", () => adFor(placement, lang), null);
  const label = dict.ads.label;
  if (!ad) {
    return (
      <div className={className}>
        <Link
          href={`/${lang}/contact?topic=sponsorship`}
          data-ad-placeholder={placement}
          className="group relative flex min-h-28 flex-col items-center justify-center gap-1 border border-dashed border-white/15 bg-white/[0.02] px-6 py-6 text-center transition hover:border-brand-500 hover:bg-white/[0.04] sm:aspect-[8/1] sm:min-h-0"
        >
          <span className="absolute top-2 left-3 text-[10px] font-bold tracking-[0.2em] text-white/30 uppercase">{label}</span>
          <span className="display text-2xl text-white/70 group-hover:text-white sm:text-3xl">{dict.ads.placeholder}</span>
          <span className="text-sm text-white/45 group-hover:text-brand-400">{dict.ads.placeholderCta}</span>
        </Link>
      </div>
    );
  }
  return (
    <div className={className}>
      <AdBanner ad={ad} label={label} />
    </div>
  );
}

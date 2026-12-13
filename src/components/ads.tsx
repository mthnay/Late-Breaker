import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { adFor, type AdPlacement } from "@/lib/ads";
import { load } from "@/lib/load";
import { AdBanner } from "./ad-banner";

/** An ad place: renders nothing unless an ad is booked for it today. Streams in on its own, so it never holds the page back. */
export function AdSlot({ placement, lang, dict, className = "" }: { placement: AdPlacement; lang: Locale; dict: Dictionary; className?: string }) {
  return (
    <Suspense fallback={null}>
      <Slot placement={placement} lang={lang} label={dict.ads.label} className={className} />
    </Suspense>
  );
}

async function Slot({ placement, lang, label, className }: { placement: AdPlacement; lang: Locale; label: string; className: string }) {
  const ad = await load("ads", () => adFor(placement, lang), null);
  if (!ad) return null;
  return (
    <div className={className}>
      <AdBanner ad={ad} label={label} />
    </div>
  );
}

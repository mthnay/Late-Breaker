import type { Metadata } from "next";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

/** Account pages are personal: never indexed, and links in them never leak the URL (tokens) as a referrer. */
export async function accountMetadata(params: Promise<{ lang: string }>, pick: (t: Awaited<ReturnType<typeof getDictionary>>["account"]) => string): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: pick(dict.account), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

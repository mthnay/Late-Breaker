import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RichText } from "@/components/RichText";
import { Arrow } from "@/components/icons";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { getBulletin } from "@/lib/bulletins";
import { requireMember } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/bulletin/[slug]">) => accountMetadata(params, (t) => t.bulletinTitle);

/** The issue's address is only known per request, so the whole page streams in behind the sign-in check. */
export default function BulletinPage({ params }: PageProps<"/[lang]/account/bulletin/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Issue params={params} />
    </Suspense>
  );
}

async function Issue({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const t: Dictionary["account"] = (await getDictionary(lang)).account;
  await requireMember(lang as Locale, `/${lang}/account/bulletin/${slug}`);
  const b = await getBulletin(lang, slug);
  if (!b) notFound();
  const date = new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(b.publishedAt));
  return (
    <article className="relative isolate bg-carbon-950 pt-32 pb-24 sm:pt-40">
      <div className="carbon absolute inset-0 -z-10 opacity-50" aria-hidden />
      <div className="container-page max-w-3xl">
        <Link href={`/${lang}/account/bulletin`} className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white">
          <Arrow dir="left" className="size-3.5" /> {t.back}
        </Link>
        <p className="eyebrow mt-8">
          {t.bulletinTitle} · {date}
        </p>
        <h1 className="display mt-4 text-4xl sm:text-6xl">{b.title}</h1>
        {b.summary && <p className="mt-6 text-xl text-white/65">{b.summary}</p>}
        <RichText text={b.body} className="mt-10" />
      </div>
    </article>
  );
}

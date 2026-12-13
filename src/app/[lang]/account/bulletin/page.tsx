import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountHeader } from "@/components/account";
import { SignOutButton } from "@/components/account-signout";
import { Arrow } from "@/components/icons";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { getBulletins } from "@/lib/bulletins";
import { load } from "@/lib/load";
import { requireMember } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/bulletin">) => accountMetadata(params, (t) => t.bulletinTitle);

export default async function BulletinListPage({ params }: PageProps<"/[lang]/account/bulletin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <List lang={lang} t={dict.account} />
    </Suspense>
  );
}

async function List({ lang, t }: { lang: Locale; t: Dictionary["account"] }) {
  const m = await requireMember(lang, `/${lang}/account/bulletin`);
  const issues = await load("bulletins", () => getBulletins(lang), []);
  const fmt = new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <AccountHeader lang={lang} t={t} member={m} tab="bulletin" signOut={<SignOutButton lang={lang} label={t.signOut} />} />
      <div className="container-page py-12">
        <p className="max-w-2xl text-lg text-white/60">{t.bulletinText}</p>
        {issues.length === 0 ? (
          <p className="mt-10 bg-carbon-800 p-10 text-center text-white/50 ring-1 ring-white/[0.07]">{t.bulletinEmpty}</p>
        ) : (
          <ol className="mt-10 grid gap-4 md:grid-cols-2">
            {issues.map((b, i) => (
              <li key={b.slug}>
                <Link href={`/${lang}/account/bulletin/${b.slug}`} className="card-race group flex h-full flex-col p-7">
                  <span className="flex items-center justify-between text-xs tracking-widest text-white/40 uppercase">
                    <span>{fmt.format(new Date(b.publishedAt))}</span>
                    <span className="font-display text-3xl font-black text-white/10 italic">#{issues.length - i}</span>
                  </span>
                  <span className="mt-3 font-display text-2xl font-bold text-white uppercase italic group-hover:text-brand-400">{b.title}</span>
                  {b.summary && <span className="mt-2 text-white/55">{b.summary}</span>}
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 font-display text-sm font-bold tracking-widest text-white uppercase italic">
                    {t.readMore} <Arrow className="size-3.5 transition group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

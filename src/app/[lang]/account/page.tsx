import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountHeader, Panel } from "@/components/account";
import { SignOutButton } from "@/components/account-signout";
import { DriverFace } from "@/components/driver-face";
import { Arrow } from "@/components/icons";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { getBulletins } from "@/lib/bulletins";
import { faceOf, getDriverFaces } from "@/lib/driver-faces";
import { teamColorByName } from "@/lib/f1-teams";
import { load } from "@/lib/load";
import { MARKETING, requireMember } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account">) => accountMetadata(params, (t) => t.nav);

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Overview lang={lang} t={dict.account} />
    </Suspense>
  );
}

async function Overview({ lang, t }: { lang: Locale; t: Dictionary["account"] }) {
  const m = await requireMember(lang);
  const [bulletins, faces] = await Promise.all([load("bulletins", () => getBulletins(lang), []), m.favoriteDriver ? getDriverFaces() : Promise.resolve({})]);
  const face = faceOf(faces, m.favoriteDriver);
  const teamColor = teamColorByName(m.favoriteTeam);
  const fmt = new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <AccountHeader lang={lang} t={t} member={m} tab="overview" signOut={<SignOutButton lang={lang} label={t.signOut} />} />
      <div className="container-page grid gap-6 py-12 lg:grid-cols-[1.4fr_1fr]">
        <Panel title={t.latestBulletin}>
          {bulletins.length === 0 ? (
            <p className="text-white/50">{t.bulletinEmpty}</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {bulletins.slice(0, 3).map((b) => (
                <li key={b.slug}>
                  <Link href={`/${lang}/account/bulletin/${b.slug}`} className="group flex items-start justify-between gap-4 py-4">
                    <span>
                      <span className="block text-xs tracking-widest text-white/40 uppercase">{fmt.format(new Date(b.publishedAt))}</span>
                      <span className="mt-1 block font-display text-xl font-bold text-white uppercase italic group-hover:text-brand-400">{b.title}</span>
                      {b.summary && <span className="mt-1 block text-sm text-white/55">{b.summary}</span>}
                    </span>
                    <Arrow className="mt-6 size-4 shrink-0 text-white/40 transition group-hover:translate-x-1 group-hover:text-white" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/${lang}/account/bulletin`} className="mt-4 inline-flex items-center gap-2 font-display text-sm font-bold tracking-widest text-white uppercase italic hover:text-brand-400">
            {t.allBulletins} <Arrow className="size-3.5" />
          </Link>
        </Panel>
        <div className="grid content-start gap-6">
          <Panel title={t.favorites}>
            {m.favoriteTeam || m.favoriteDriver ? (
              <div className="grid gap-3">
                {m.favoriteTeam && (
                  <div className="flex items-center gap-4 bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
                    <span className="h-10 w-2 -skew-x-12" style={{ background: teamColor }} aria-hidden />
                    <span>
                      <span className="block text-xs tracking-widest text-white/40 uppercase">{t.favoriteTeam}</span>
                      <span className="font-display text-xl font-bold text-white uppercase italic">{m.favoriteTeam}</span>
                    </span>
                  </div>
                )}
                {m.favoriteDriver && (
                  <div className="flex items-center gap-4 bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
                    <DriverFace src={face?.src} credit={face?.credit} code={m.favoriteDriver.split(" ").pop()?.slice(0, 3).toUpperCase() ?? ""} color={teamColor} className="h-12 w-14" />
                    <span>
                      <span className="block text-xs tracking-widest text-white/40 uppercase">{t.favoriteDriver}</span>
                      <span className="font-display text-xl font-bold text-white uppercase italic">{m.favoriteDriver}</span>
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-4">
                <p className="text-white/50">{t.noFavorites}</p>
                <div>
                  <Link href={`/${lang}/account/profile`} className="btn-race px-6 py-3 text-sm">
                    {t.pickFavorites}
                  </Link>
                </div>
              </div>
            )}
          </Panel>
          <Panel title={t.yourPermissions}>
            <ul className="grid gap-2">
              {MARKETING.map((k) => (
                <li key={k} className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-white/75">{t.mkt[k].title}</span>
                  <span className={`px-2 py-0.5 text-xs font-bold tracking-wider uppercase ${m.marketing[k] ? "bg-emerald-500/15 text-emerald-300" : "bg-white/[0.06] text-white/45"}`}>
                    {m.marketing[k] ? t.on : t.off}
                  </span>
                </li>
              ))}
            </ul>
            <Link href={`/${lang}/account/settings`} className="mt-5 inline-flex items-center gap-2 font-display text-sm font-bold tracking-widest text-white uppercase italic hover:text-brand-400">
              {t.manage} <Arrow className="size-3.5" />
            </Link>
          </Panel>
        </div>
      </div>
    </>
  );
}

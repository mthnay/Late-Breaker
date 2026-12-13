import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/tr";
import type { Member } from "@/lib/members";
import { ResendVerifyForm } from "./account-forms";
import { CheckIcon } from "./icons";
import { SpeedLines } from "./race";

type T = Dictionary["account"];

/** Sign-in, sign-up and the e-mail link pages: a pitch on the left, the form on a card. */
export function AuthShell({ t, title, text, perks, children }: { t: T; title: string; text: string; perks?: boolean; children: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-carbon-950 pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="carbon absolute inset-0 -z-10 opacity-70" aria-hidden />
      <div className="absolute -top-64 -left-64 -z-10 size-[52rem] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand-600)_18%,transparent),transparent)]" aria-hidden />
      <SpeedLines />
      <div className="container-page grid items-start gap-12 lg:grid-cols-[1fr_minmax(0,32rem)] lg:gap-20">
        <div className="lg:pt-8">
          <p className="eyebrow animate-rise">{t.eyebrow}</p>
          <h1 className="display mt-4 animate-rise text-5xl [animation-delay:80ms] sm:text-7xl">{title}</h1>
          <p className="mt-6 max-w-xl animate-rise text-lg text-white/60 [animation-delay:160ms]">{text}</p>
          {perks && (
            <ul className="mt-8 grid animate-rise gap-3 [animation-delay:240ms]">
              {t.perks.map((p) => (
                <li key={p} className="flex items-center gap-3 font-display text-lg font-bold tracking-wide text-white uppercase italic">
                  <span className="grid size-7 place-items-center bg-brand-600 [clip-path:polygon(4px_0,100%_0,calc(100%-4px)_100%,0_100%)]">
                    <CheckIcon className="size-3.5" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="relative animate-rise bg-carbon-800/90 p-6 ring-1 ring-white/[0.08] [animation-delay:200ms] sm:p-9">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-600 via-brand-500 to-transparent" aria-hidden />
          {children}
        </div>
      </div>
    </section>
  );
}

export type AccountTab = "overview" | "profile" | "bulletin" | "settings";
const TABS: { id: AccountTab; path: string }[] = [
  { id: "overview", path: "" },
  { id: "profile", path: "/profile" },
  { id: "bulletin", path: "/bulletin" },
  { id: "settings", path: "/settings" },
];

/** Top of every signed-in page: greeting, the tabs and, until the address is proven, a reminder. */
export function AccountHeader({ lang, t, member, tab, signOut }: { lang: Locale; t: T; member: Member; tab: AccountTab; signOut: ReactNode }) {
  const name = member.displayName || member.email.split("@")[0];
  const since = new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { month: "long", year: "numeric" }).format(member.createdAt);
  return (
    <section className="relative isolate overflow-hidden border-b border-white/[0.06] bg-carbon-950 pt-32 sm:pt-40">
      <div className="carbon absolute inset-0 -z-10 opacity-70" aria-hidden />
      <div className="absolute -top-64 -right-64 -z-10 size-[52rem] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--team-accent,var(--color-brand-600))_20%,transparent),transparent)]" aria-hidden />
      <SpeedLines />
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid size-16 shrink-0 place-items-center bg-brand-600 font-display text-3xl font-black text-white uppercase italic [clip-path:polygon(10px_0,100%_0,calc(100%-10px)_100%,0_100%)] sm:size-20 sm:text-4xl">
              {name.slice(0, 1)}
            </span>
            <div>
              <p className="eyebrow">{t.memberSince.replace("{d}", since)}</p>
              <h1 className="display mt-2 text-4xl break-all sm:text-6xl">{t.hello.replace("{name}", name)}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {member.role === "admin" && (
              <Link href="/admin" className="btn-race px-5 py-2.5 text-sm">
                {t.adminPanel}
              </Link>
            )}
            {signOut}
          </div>
        </div>
        {!member.verified && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 bg-amber-400/10 px-5 py-4 text-sm text-amber-100 ring-1 ring-amber-300/25">
            <span>{t.unverified}</span>
            <ResendVerifyForm lang={lang} t={t} />
          </div>
        )}
        <nav aria-label={t.nav} className="-mb-px mt-10 flex gap-1 overflow-x-auto">
          {TABS.map((x) => (
            <Link
              key={x.id}
              href={`/${lang}/account${x.path}`}
              aria-current={x.id === tab ? "page" : undefined}
              className="relative shrink-0 border-b-2 border-transparent px-4 py-4 font-display text-sm font-bold tracking-[0.12em] whitespace-nowrap text-white/55 uppercase italic transition hover:text-white aria-[current=page]:border-brand-600 aria-[current=page]:text-white"
            >
              {t.tabs[x.id]}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

/** A titled block on the account pages. */
export function Panel({ title, text, children, tone }: { title: string; text?: string; children: ReactNode; tone?: "danger" }) {
  return (
    <section className={`bg-carbon-800 p-6 ring-1 sm:p-8 ${tone === "danger" ? "ring-brand-600/30" : "ring-white/[0.07]"}`}>
      <h2 className="font-display text-2xl font-bold tracking-wide text-white uppercase italic">{title}</h2>
      {text && <p className="mt-2 max-w-2xl text-sm text-white/55">{text}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/race";
import { CopyButton } from "@/components/weekend-client";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { getRegistrationByToken, type RegStatus } from "@/lib/registrations";
import { getSettings } from "@/lib/settings";
import { formatIban } from "@/lib/settings-schema";
import { formatDay } from "@/lib/time";
import { FlagIcon } from "@/components/icons";

// Private page: never indexed, and the token in the URL is not sent on to other sites.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function RegistrationPage({ params, searchParams }: PageProps<"/[lang]/registration/[token]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <section className="container-page max-w-4xl pt-36 pb-24 sm:pt-44">
      <Suspense fallback={<div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
        <Details lang={lang} dict={dict} params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

const TONE: Record<RegStatus, string> = {
  pending: "bg-gold/15 text-gold ring-gold/40",
  paid: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/40",
  waitlist: "bg-white/10 text-white/70 ring-white/20",
  cancelled: "bg-brand-600/15 text-brand-400 ring-brand-600/40",
};

async function Details({
  lang,
  dict,
  params,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = dict.register;
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const [reg, settings] = await Promise.all([load("registration", () => getRegistrationByToken(token, lang), null), getSettings()]);
  if (!reg) return <EmptyState>{t.notFound}</EmptyState>;

  const money = (n: number) => `${new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-GB").format(n)} ₺`;
  const needsPayment = reg.status === "pending" && !!reg.amount;
  const days = Number(settings.payment_days) || 3;
  const payBy = new Date(new Date(reg.status_at).getTime() + days * 86_400_000);
  const bank: [string, string, boolean][] = (
    [
      [t.holder, settings.bank_holder, false],
      [t.bank, settings.bank_name, false],
      [t.iban, settings.bank_iban ? formatIban(settings.bank_iban) : "", true],
    ] as [string, string, boolean][]
  ).filter(([, v]) => v);

  return (
    <>
      {sp.new && (
        <div role="status" className="pop-in relative mb-10 overflow-hidden bg-brand-600 p-6 text-snow sm:p-8">
          <div className="checker absolute inset-x-0 top-0 h-2 text-snow/25" aria-hidden />
          <p className="display flex items-center gap-3 text-3xl sm:text-4xl">
            <FlagIcon className="size-[1em] shrink-0" /> {t.received}
          </p>
          <p className="mt-2 text-snow/85">{t.bookmark}</p>
        </div>
      )}

      <p className="eyebrow">{t.statusTitle}</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">
        <Link href={`/${lang}/calendar/${reg.event_slug}`} className="transition hover:text-brand-400">
          {reg.event_title}
        </Link>
      </h1>
      <p className="mt-3 text-white/60">
        {formatDay(reg.starts_at, lang, { weekday: "long", hour: "2-digit", minute: "2-digit" })}
        {(reg.venue || reg.city) && ` · ${[reg.venue, reg.city].filter(Boolean).join(", ")}`}
      </p>

      <div className="mt-10 grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-3">
        <div className="bg-carbon-900 p-6">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-white/45 uppercase">{t.statusLabel}</p>
          <p className={`mt-3 inline-flex px-3 py-1.5 text-sm font-bold tracking-[0.12em] uppercase ring-1 ${TONE[reg.status]}`}>{t.statuses[reg.status]}</p>
        </div>
        <div className="bg-carbon-900 p-6">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-white/45 uppercase">{t.code}</p>
          <p className="display mt-2 text-3xl tracking-wider">{reg.code}</p>
        </div>
        <div className="bg-carbon-900 p-6">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-white/45 uppercase">{t.amount}</p>
          <p className="display mt-2 text-3xl tabular-nums">{reg.amount ? money(reg.amount) : t.free}</p>
        </div>
      </div>

      <p className="mt-8 max-w-2xl text-lg text-white/75">{t.statusText[reg.status]}</p>

      {needsPayment && (
        <div className="force-dark relative mt-10 overflow-hidden bg-carbon-900 p-6 text-white ring-1 ring-white/10 sm:p-8">
          <div className="checker absolute inset-x-0 top-0 h-2 text-white/10" aria-hidden />
          <h2 className="display text-3xl">{t.payTitle}</h2>
          {bank.length ? (
            <dl className="mt-6 divide-y divide-white/[0.07]">
              {bank.map(([k, v, copy]) => (
                <div key={k} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
                  <dt className="w-36 shrink-0 text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">{k}</dt>
                  <dd className={`min-w-0 flex-1 font-semibold ${copy ? "font-mono text-lg tracking-wide" : ""}`}>{v}</dd>
                  {copy && <CopyButton value={v.replace(/\s+/g, "")} label={t.copy} copiedLabel={t.copied} className="btn-line px-3 py-1.5 text-xs" />}
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
                <dt className="w-36 shrink-0 text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">{t.reference}</dt>
                <dd className="min-w-0 flex-1">
                  <span className="font-mono text-lg font-semibold tracking-wide text-gold">{reg.code}</span>
                  <span className="block text-xs text-white/45">{t.referenceHint}</span>
                </dd>
                <CopyButton value={reg.code} label={t.copy} copiedLabel={t.copied} className="btn-line px-3 py-1.5 text-xs" />
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
                <dt className="w-36 shrink-0 text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">{t.payBy}</dt>
                <dd className="font-semibold">{formatDay(payBy, lang, { weekday: "long" })}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-white/60">{t.payMissing}</p>
          )}
        </div>
      )}

      <p className="mt-10 text-sm text-white/45">
        {t.registeredOn}: {formatDay(reg.created_at, lang, { hour: "2-digit", minute: "2-digit" })}
        {!sp.new && ` · ${t.bookmark}`}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/${lang}/calendar/${reg.event_slug}`} className="btn-line">
          ← {t.toEvent}
        </Link>
        <Link href={`/${lang}/contact`} className="btn-line">
          {t.contact}
        </Link>
      </div>
    </>
  );
}

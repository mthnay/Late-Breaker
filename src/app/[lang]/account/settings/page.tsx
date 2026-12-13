import { notFound } from "next/navigation";
import { Suspense } from "react";
import { signOutEverywhereAction } from "@/app/account-actions";
import { AccountHeader, Panel } from "@/components/account";
import { DeleteAccountForm, MarketingForm, PasswordForm } from "@/components/account-forms";
import { SignOutButton } from "@/components/account-signout";
import { DownloadIcon } from "@/components/icons";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { requireMember } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/settings">) => accountMetadata(params, (t) => t.tabs.settings);

export default async function SettingsPage({ params }: PageProps<"/[lang]/account/settings">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Settings lang={lang} t={dict.account} />
    </Suspense>
  );
}

async function Settings({ lang, t }: { lang: Locale; t: Dictionary["account"] }) {
  const m = await requireMember(lang, `/${lang}/account/settings`);
  return (
    <>
      <AccountHeader lang={lang} t={t} member={m} tab="settings" signOut={<SignOutButton lang={lang} label={t.signOut} />} />
      <div className="container-page grid gap-6 py-12">
        <Panel title={t.marketingTitle} text={t.marketingText}>
          <MarketingForm t={t} initial={m.marketing} />
        </Panel>
        <Panel title={t.passwordTitle}>
          <PasswordForm t={t} />
        </Panel>
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={t.sessionsTitle} text={t.sessionsText}>
            <form action={signOutEverywhereAction}>
              <input type="hidden" name="lang" value={lang} />
              <button type="submit" className="btn-line px-6 py-3 text-sm">
                {t.sessionsButton}
              </button>
            </form>
          </Panel>
          <Panel title={t.dataTitle} text={t.dataText}>
            <a href="/api/account/export" download className="btn-line px-6 py-3 text-sm">
              <DownloadIcon /> {t.exportButton}
            </a>
          </Panel>
        </div>
        <Panel title={t.deleteTitle} text={t.deleteText} tone="danger">
          <DeleteAccountForm lang={lang} t={t} />
        </Panel>
      </div>
    </>
  );
}

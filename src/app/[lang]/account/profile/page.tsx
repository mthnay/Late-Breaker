import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountHeader, Panel } from "@/components/account";
import { EmailForm, ProfileForm } from "@/components/account-forms";
import { SignOutButton } from "@/components/account-signout";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { PICKABLE_TEAMS } from "@/lib/f1-teams";
import { cachedF1Grid } from "@/lib/live/f1-drivers";
import { load } from "@/lib/load";
import { requireMember } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/profile">) => accountMetadata(params, (t) => t.profileTitle);

export default async function ProfilePage({ params }: PageProps<"/[lang]/account/profile">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Profile lang={lang} t={dict.account} />
    </Suspense>
  );
}

async function Profile({ lang, t }: { lang: Locale; t: Dictionary["account"] }) {
  const m = await requireMember(lang, `/${lang}/account/profile`);
  const grid = await load("f1:grid", cachedF1Grid, null);
  const drivers = (grid?.drivers ?? []).map((d) => d.name).sort((a, b) => a.localeCompare(b, lang));
  return (
    <>
      <AccountHeader lang={lang} t={t} member={m} tab="profile" signOut={<SignOutButton lang={lang} label={t.signOut} />} />
      <div className="container-page grid gap-6 py-12">
        <Panel title={t.profileTitle}>
          <ProfileForm
            t={t}
            teams={PICKABLE_TEAMS.map((x) => x.name)}
            drivers={drivers}
            initial={{ displayName: m.displayName, favoriteTeam: m.favoriteTeam, favoriteDriver: m.favoriteDriver, locale: m.locale }}
          />
        </Panel>
        <Panel title={t.emailTitle} text={`${m.email} · ${t.emailText}`}>
          <EmailForm t={t} pending={m.pendingEmail} />
        </Panel>
      </div>
    </>
  );
}

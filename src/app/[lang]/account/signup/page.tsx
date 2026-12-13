import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/account";
import { SignupForm } from "@/components/account-forms";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { getMember } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/signup">) => accountMetadata(params, (t) => t.signUp);

export default async function SignupPage({ params }: PageProps<"/[lang]/account/signup">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).account;
  return (
    <AuthShell t={t} title={t.signupTitle} text={t.signupText} perks>
      <Suspense fallback={null}>
        <Form lang={lang} t={t} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ lang, t }: { lang: Locale; t: Awaited<ReturnType<typeof getDictionary>>["account"] }) {
  if (await getMember()) redirect(`/${lang}/account`);
  return <SignupForm lang={lang} t={t} />;
}

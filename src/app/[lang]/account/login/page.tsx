import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/account";
import { LoginForm } from "@/components/account-forms";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { getMember, safeNext } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/login">) => accountMetadata(params, (t) => t.signIn);

export default async function LoginPage({ params, searchParams }: PageProps<"/[lang]/account/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).account;
  return (
    <AuthShell t={t} title={t.loginTitle} text={t.loginText} perks>
      <Suspense fallback={null}>
        <Form lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ lang, t, searchParams }: { lang: Locale; t: Awaited<ReturnType<typeof getDictionary>>["account"]; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next, lang);
  if (await getMember()) redirect(next);
  return <LoginForm lang={lang} t={t} next={next} />;
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/account";
import { ResetForm } from "@/components/account-forms";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";
import { peekResetToken } from "@/lib/members";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/reset">) => accountMetadata(params, (t) => t.resetTitle);

/** Reached from the password reset e-mail. */
export default async function ResetPage({ params, searchParams }: PageProps<"/[lang]/account/reset">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).account;
  return (
    <AuthShell t={t} title={t.resetTitle} text={t.resetText}>
      <Suspense fallback={null}>
        <Form lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ lang, t, searchParams }: { lang: Locale; t: Awaited<ReturnType<typeof getDictionary>>["account"]; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const token = String((await searchParams).token ?? "");
  if (!(await peekResetToken(token))) {
    return (
      <div className="grid gap-6">
        <p role="alert" className="text-lg text-white/60">{t.resetInvalid}</p>
        <div>
          <Link href={`/${lang}/account/forgot`} className="btn-race px-7 py-3.5">
            {t.forgotButton}
          </Link>
        </div>
      </div>
    );
  }
  return <ResetForm lang={lang} t={t} token={token} />;
}

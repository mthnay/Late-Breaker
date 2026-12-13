import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/account";
import { VerifyForm } from "@/components/account-forms";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/verify">) => accountMetadata(params, (t) => t.verifyTitle);

/** Reached from the verification and e-mail change e-mails; a button press confirms. */
export default async function VerifyPage({ params, searchParams }: PageProps<"/[lang]/account/verify">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).account;
  return (
    <AuthShell t={t} title={t.verifyTitle} text={t.verifyText}>
      <Suspense fallback={null}>
        {searchParams.then((sp) => (
          <VerifyForm lang={lang} t={t} token={typeof sp.token === "string" ? sp.token : ""} />
        ))}
      </Suspense>
    </AuthShell>
  );
}

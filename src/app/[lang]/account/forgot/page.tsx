import { notFound } from "next/navigation";
import { AuthShell } from "@/components/account";
import { ForgotForm } from "@/components/account-forms";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { accountMetadata } from "@/lib/account-page";

export const generateMetadata = ({ params }: PageProps<"/[lang]/account/forgot">) => accountMetadata(params, (t) => t.forgotTitle);

export default async function ForgotPage({ params }: PageProps<"/[lang]/account/forgot">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).account;
  return (
    <AuthShell t={t} title={t.forgotTitle} text={t.forgotText}>
      <ForgotForm lang={lang} t={t} />
    </AuthShell>
  );
}

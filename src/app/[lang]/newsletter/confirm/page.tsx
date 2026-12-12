import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ConfirmSubscriptionForm from "@/components/ConfirmSubscriptionForm";
import { PageHero } from "@/components/race";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/newsletter/confirm">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.newsletter.confirmTitle, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

/** Second step of the double opt-in, reached from the confirmation e-mail. */
export default async function ConfirmPage({ params, searchParams }: PageProps<"/[lang]/newsletter/confirm">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero title={dict.newsletter.confirmTitle} subtitle={dict.newsletter.confirmText} />
      <section className="container-page py-16">
        <Suspense fallback={null}>
          {searchParams.then((sp) => (
            <ConfirmSubscriptionForm token={typeof sp.token === "string" ? sp.token : ""} t={dict.newsletter} />
          ))}
        </Suspense>
      </section>
    </>
  );
}

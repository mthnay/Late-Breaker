import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHero } from "@/components/race";
import UnsubscribeForm from "@/components/UnsubscribeForm";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/newsletter">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.newsletter.unsubTitle, robots: { index: false, follow: false } };
}

/** Unsubscribe page reached from the personal link in each newsletter. Needs a click, so link scanners can't unsubscribe anyone. */
export default async function NewsletterPage({ params, searchParams }: PageProps<"/[lang]/newsletter">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero title={dict.newsletter.unsubTitle} subtitle={dict.newsletter.unsubText} />
      <section className="container-page py-16">
        <Suspense fallback={null}>
          {searchParams.then((sp) => (
            <UnsubscribeForm token={typeof sp.token === "string" ? sp.token : ""} t={dict.newsletter} />
          ))}
        </Suspense>
      </section>
    </>
  );
}

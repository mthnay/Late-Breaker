import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ContactForm from "@/components/ContactForm";
import ContactInfo from "@/components/ContactInfo";
import { PageHero } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { isFixedTopic } from "@/lib/contact";
import { load } from "@/lib/load";
import { getActiveServices } from "@/lib/services";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.contact.title, description: dict.contact.subtitle, alternates: alternatesFor(lang, "/contact") };
}

export default async function ContactPage({ params, searchParams }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <PageHero eyebrow={dict.nav.contact} title={dict.contact.title} subtitle={dict.contact.subtitle} />
      <section className="container-page grid gap-14 py-16 lg:grid-cols-[2fr_1fr]">
        <Suspense fallback={<div className="h-[34rem] animate-pulse bg-white/[0.04]" />}>
          <ContactFormWithTopics lang={lang} t={dict.contact} packageMessage={dict.partners.packageMessage} searchParams={searchParams} />
        </Suspense>
        <aside className="relative h-fit overflow-hidden bg-carbon-800 p-8 ring-1 ring-white/[0.07]">
          <span className="absolute top-0 left-0 h-1 w-20 bg-brand-600" aria-hidden />
          <h2 className="display mb-8 text-3xl">{dict.contact.infoTitle}</h2>
          <Suspense fallback={<div className="h-40 animate-pulse bg-white/[0.04]" />}>
            <ContactInfo lang={lang} t={dict.contact} />
          </Suspense>
        </aside>
      </section>
    </>
  );
}

async function ContactFormWithTopics({
  lang,
  t,
  packageMessage,
  searchParams,
}: {
  lang: Locale;
  t: Dictionary["contact"];
  packageMessage: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const services = (await load("contact-topics", () => getActiveServices(lang), [])).map(({ slug, title }) => ({ slug, title }));
  const { topic, event, package: pkg } = await searchParams;
  // ?topic= preselects a program or fixed topic; ?event= pre-fills the message (from an event's register button).
  const defaultTopic =
    typeof topic === "string" && (isFixedTopic(topic) || services.some((s) => s.slug === topic)) ? topic : "";
  const defaultMessage =
    typeof event === "string" && event.length <= 140
      ? t.form.eventMessage.replace("{event}", event)
      : typeof pkg === "string" && pkg.length <= 60
        ? packageMessage.replace("{package}", pkg)
        : "";
  return <ContactForm key={`${defaultTopic}|${defaultMessage}`} lang={lang} t={t} services={services} defaultTopic={defaultTopic} defaultMessage={defaultMessage} />;
}

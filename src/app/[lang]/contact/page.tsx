import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import PageHeader from "@/components/PageHeader";
import { Suspense } from "react";
import { connection } from "next/server";
import ContactForm from "@/components/ContactForm";
import ContactInfo from "@/components/ContactInfo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getActiveServices } from "@/lib/services";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.contact.title, description: dict.contact.subtitle, alternates: alternatesFor(lang, "/contact") };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <PageHeader title={dict.contact.title} subtitle={dict.contact.subtitle} />
      <section className="container-page grid gap-12 py-16 lg:grid-cols-[2fr_1fr]">
        <Suspense fallback={<div className="h-[34rem] animate-pulse rounded-2xl bg-slate-50" />}>
          <ContactFormWithServices lang={lang} t={dict.contact} />
        </Suspense>
        <aside className="h-fit space-y-6 rounded-2xl bg-slate-50 p-6 text-sm ring-1 ring-slate-200">
          <h2 className="text-base font-semibold">{dict.contact.infoTitle}</h2>
          <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-white" />}>
            <ContactInfo lang={lang} t={dict.contact} />
          </Suspense>
        </aside>
      </section>
    </>
  );
}

async function ContactFormWithServices({ lang, t }: { lang: Locale; t: Dictionary["contact"] }) {
  await connection(); // outside the try: stops prerendering here during the build
  let services: { slug: string; title: string }[] = [];
  try {
    services = (await getActiveServices(lang)).map(({ slug, title }) => ({ slug, title }));
  } catch (err) {
    console.error("[contact] could not load services", err);
  }
  return <ContactForm lang={lang} t={t} services={services} />;
}

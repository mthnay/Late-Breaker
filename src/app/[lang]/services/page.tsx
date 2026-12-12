import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import PageHeader from "@/components/PageHeader";
import { Suspense } from "react";
import ServicesGrid, { ServicesSkeleton } from "@/components/ServicesGrid";
import CtaBanner from "@/components/CtaBanner";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.services.title, description: dict.services.subtitle, alternates: alternatesFor(lang, "/services") };
}

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <PageHeader title={dict.services.title} subtitle={dict.services.subtitle} />
      <section className="container-page py-16">
        <Suspense fallback={<ServicesSkeleton />}>
          <ServicesGrid lang={lang} detailed emptyText={dict.services.empty} />
        </Suspense>
      </section>
      <CtaBanner lang={lang} cta={dict.cta} />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { Suspense } from "react";
import ServicesGrid, { ServicesSkeleton } from "@/components/ServicesGrid";
import ProjectsGrid from "@/components/ProjectsGrid";
import OrganizationJsonLd from "@/components/OrganizationJsonLd";
import CtaBanner from "@/components/CtaBanner";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { alternates: alternatesFor(lang, "") } : {};
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_70%_-10%,var(--color-brand-100),transparent)]" />
        <div className="container-page py-24 sm:py-32">
          <p className="inline-flex rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
            {dict.hero.eyebrow}
          </p>
          <h1 className="mt-6 max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {dict.hero.title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">{dict.hero.subtitle}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={`/${lang}/contact`} className="btn-primary px-6 py-3">
              {dict.hero.primary}
            </Link>
            <Link href={`/${lang}/services`} className="btn-ghost px-6 py-3">
              {dict.hero.secondary}
            </Link>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="container-page py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">{dict.services.title}</h2>
            <p className="mt-2 text-slate-600">{dict.services.subtitle}</p>
          </div>
          <Link href={`/${lang}/services`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            {dict.services.more} →
          </Link>
        </div>
        <div className="mt-10">
          <Suspense fallback={<ServicesSkeleton />}>
            <ServicesGrid lang={lang} emptyText={dict.services.empty} />
          </Suspense>
        </div>
      </section>

      {/* Featured projects: the whole section only renders when there are featured projects */}
      <Suspense fallback={null}>
        <section className="container-page pb-20">
          <ProjectsGrid
            lang={lang}
            featuredOnly
            header={
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <h2 className="text-3xl font-semibold tracking-tight">{dict.projects.featuredTitle}</h2>
                <Link href={`/${lang}/projects`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                  {dict.projects.all} →
                </Link>
              </div>
            }
          />
        </section>
      </Suspense>

      {/* Process */}
      <section className="bg-slate-50 py-20">
        <div className="container-page">
          <h2 className="text-3xl font-semibold tracking-tight">{dict.process.title}</h2>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {dict.process.steps.map((step, i) => (
              <li key={step.title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
                <span className="font-mono text-sm text-brand-600">0{i + 1}</span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Why us */}
      <section className="container-page py-20">
        <h2 className="text-3xl font-semibold tracking-tight">{dict.why.title}</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {dict.why.items.map((item) => (
            <div key={item.title} className="border-l-2 border-brand-500 pl-5">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <CtaBanner lang={lang} cta={dict.cta} />
      <Suspense fallback={null}>
        <OrganizationJsonLd description={dict.meta.description} />
      </Suspense>
    </>
  );
}

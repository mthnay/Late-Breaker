import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import CtaBanner from "@/components/CtaBanner";
import PageHeader from "@/components/PageHeader";
import ProjectsGrid, { ProjectsSkeleton } from "@/components/ProjectsGrid";

export async function generateMetadata({ params }: PageProps<"/[lang]/projects">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.projects.title,
    description: dict.projects.subtitle,
    alternates: alternatesFor(lang, "/projects"),
  };
}

export default async function ProjectsPage({ params }: PageProps<"/[lang]/projects">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <PageHeader title={dict.projects.title} subtitle={dict.projects.subtitle} />
      <section className="container-page py-16">
        <Suspense fallback={<ProjectsSkeleton count={6} />}>
          <ProjectsGrid lang={lang} emptyText={dict.projects.empty} />
        </Suspense>
      </section>
      <CtaBanner lang={lang} cta={dict.cta} />
    </>
  );
}

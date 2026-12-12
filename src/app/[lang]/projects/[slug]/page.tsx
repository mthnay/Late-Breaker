import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import CtaBanner from "@/components/CtaBanner";
import { mediaUrl } from "@/lib/media";
import { getProject } from "@/lib/projects";

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const project = await getProject(lang, slug).catch(() => null);
  if (!project) return {};
  const img = mediaUrl(project.image_id);
  return {
    title: project.title,
    description: project.summary,
    alternates: alternatesFor(lang, `/projects/${slug}`),
    openGraph: { title: project.title, description: project.summary, ...(img ? { images: [img] } : {}) },
  };
}

export default async function ProjectPage({ params }: PageProps<"/[lang]/projects/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, project] = await Promise.all([getDictionary(lang), getProject(lang, slug)]);
  if (!project) notFound();

  const img = mediaUrl(project.image_id);
  const paragraphs = project.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const facts: [string, string][] = [
    ...(project.client ? [[dict.projects.client, project.client] as [string, string]] : []),
    ...(project.year ? [[dict.projects.year, String(project.year)] as [string, string]] : []),
  ];

  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-b from-brand-50/60 to-white">
        <div className="container-page py-14 sm:py-16">
          <Link href={`/${lang}/projects`} className="text-sm text-slate-500 hover:text-slate-900">
            ← {dict.projects.back}
          </Link>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{project.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">{project.summary}</p>
        </div>
      </section>

      <section className="container-page grid gap-12 py-14 lg:grid-cols-[2fr_1fr]">
        <div>
          {img && (
            <div className="relative mb-10 aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-slate-200">
              <Image src={img} alt={project.title} fill unoptimized priority sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
            </div>
          )}
          <div className="space-y-5 text-lg leading-8 text-slate-700">
            {paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
        </div>

        <aside className="h-fit space-y-5 rounded-2xl bg-slate-50 p-6 text-sm ring-1 ring-slate-200">
          {facts.map(([k, v]) => (
            <div key={k}>
              <p className="text-slate-500">{k}</p>
              <p className="font-medium">{v}</p>
            </div>
          ))}
          {project.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {project.tags.map((t) => (
                <li key={t} className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {project.url && (
            <a href={project.url} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
              {dict.projects.visit} ↗
            </a>
          )}
        </aside>
      </section>

      <CtaBanner lang={lang} cta={dict.cta} />
    </>
  );
}

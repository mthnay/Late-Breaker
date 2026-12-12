import { connection } from "next/server";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { getProjects, type PublicProject } from "@/lib/projects";
import ProjectCard from "./ProjectCard";

const gridClass = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

/**
 * Projects from the database. Render inside <Suspense>.
 * With `featuredOnly`, renders nothing at all (not even `header`) when there are no featured projects.
 */
export default async function ProjectsGrid({
  lang,
  featuredOnly = false,
  emptyText,
  header,
}: {
  lang: Locale;
  featuredOnly?: boolean;
  emptyText?: string;
  header?: ReactNode;
}) {
  await connection(); // outside the try: stops prerendering here during the build
  let projects: PublicProject[];
  try {
    projects = await getProjects(lang, { featuredOnly });
  } catch (err) {
    console.error("[projects] could not load projects", err);
    projects = [];
  }

  if (projects.length === 0) {
    return emptyText ? (
      <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">{emptyText}</p>
    ) : null;
  }

  return (
    <>
      {header}
      <div className={gridClass}>
        {projects.map((p) => (
          <ProjectCard key={p.slug} project={p} lang={lang} />
        ))}
      </div>
    </>
  );
}

export function ProjectsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className={gridClass} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
      ))}
    </div>
  );
}

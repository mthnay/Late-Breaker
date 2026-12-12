import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectForm from "@/components/admin/ProjectForm";
import { requireAdmin } from "@/lib/auth";
import { getProjectById } from "@/lib/projects";

export const metadata: Metadata = { title: "Projeyi düzenle" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  const project = Number.isInteger(id) ? await getProjectById(id) : null;
  if (!project) notFound();

  return (
    <>
      <Link href="/admin/projects" className="text-sm text-slate-500 hover:text-slate-900">
        ← Projeler
      </Link>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{project.title_tr}</h1>
        {project.is_active && (
          <a href={`/tr/projects/${project.slug}`} target="_blank" className="text-sm text-brand-600 hover:underline">
            Sitede gör ↗
          </a>
        )}
      </div>
      <ProjectForm initial={project} />
    </>
  );
}

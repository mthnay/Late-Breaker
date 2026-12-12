import type { Metadata } from "next";
import Link from "next/link";
import ProjectForm from "@/components/admin/ProjectForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni proje" };

export default async function NewProjectPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/projects" className="text-sm text-slate-500 hover:text-slate-900">
        ← Projeler
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni proje</h1>
      <ProjectForm
        initial={{
          slug: "",
          client: "",
          year: null,
          url: "",
          tags: [],
          image_id: null,
          is_active: true,
          is_featured: false,
          sort_order: 100,
          title_tr: "",
          title_en: "",
          summary_tr: "",
          summary_en: "",
          body_tr: "",
          body_en: "",
        }}
      />
    </>
  );
}

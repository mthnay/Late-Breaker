import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import TemplateForm from "@/components/admin/TemplateForm";
import { requireAdmin } from "@/lib/auth";
import { templates } from "@/lib/editorial";

export const metadata: Metadata = { title: "Şablonu düzenle" };

export default async function EditTemplatePage({ params }: PageProps<"/admin/news/templates/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  const t = Number.isInteger(id) ? await templates.get(id) : null;
  if (!t) notFound();
  return (
    <>
      <BackLink href="/admin/news/templates">Şablonlar</BackLink>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t.name}</h1>
        <Link href={`/admin/news/new?template=${t.id}`} className="btn-ghost">
          Bu şablonla haber yaz
        </Link>
      </div>
      <TemplateForm initial={t} />
    </>
  );
}

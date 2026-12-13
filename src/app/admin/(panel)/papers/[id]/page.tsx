import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { PaperForm } from "@/components/admin/CornerForms";
import { requireAdmin } from "@/lib/auth";
import { paperGet } from "@/lib/paper";

export const metadata: Metadata = { title: "Gazete sayısını düzenle" };

export default async function EditPaperPage({
  params,
}: PageProps<"/admin/papers/[id]">) {
  await requireAdmin();
  const row = await paperGet(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/papers">Haftalık gazete</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">
        {row.title_tr || row.title_en}
      </h1>
      <PaperForm initial={row} />
    </>
  );
}

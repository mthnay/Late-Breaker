import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { SeriesForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { seriesRepo } from "@/lib/series";

export const metadata: Metadata = { title: "Seriyi düzenle" };

export default async function EditSeriesPage({ params }: PageProps<"/admin/series/[id]">) {
  await requireAdmin();
  const row = await seriesRepo.get(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/series">Seriler</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.name_tr || row.name_en}</h1>
      <SeriesForm initial={{ ...row, match_words: row.match_words.join(", ") }} />
    </>
  );
}

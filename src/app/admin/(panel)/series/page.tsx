import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { seriesRepo } from "@/lib/series";

export const metadata: Metadata = { title: "Seriler" };

export default async function AdminSeriesPage() {
  await requireAdmin();
  const rows = await seriesRepo.list();
  return (
    <>
      <ContentHeader
        title="Seriler"
        newHref="/admin/series/new"
        newLabel="Yeni seri"
        intro='Sitedeki seri çubuğu, /series sayfası ve Türk sporcular sayfasındaki gruplar. Canlı bölümü olmayan seriler için "yakında" sayfası açılır; takip edilen sporcular eşleşen kelimelere göre bu sayfalarda listelenir.'
      />
      <ContentList
        entity="series"
        basePath="/admin/series"
        empty="Henüz seri yok."
        items={rows.map((s) => ({
          id: s.id,
          title: s.name_tr || s.name_en,
          active: s.is_active,
          meta: (
            <>
              <span className="mr-1.5 inline-block size-2.5 rounded-full align-middle" style={{ background: s.color }} aria-hidden />
              {[s.short_name, s.live_path ? `canlı: ${s.live_path}` : "yakında", `sıra ${s.sort_order}`].join(" · ")}
            </>
          ),
        }))}
      />
    </>
  );
}

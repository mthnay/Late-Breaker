import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { paperList, parseStories } from "@/lib/paper";

export const metadata: Metadata = { title: "Haftalık gazete" };

export default async function AdminPapersPage() {
  await requireAdmin();
  const rows = await paperList();
  return (
    <>
      <ContentHeader
        title="Haftalık gazete"
        newHref="/admin/papers/new"
        newLabel="Yeni sayı"
        intro="F1 sayfasındaki gazete köşesi. Her hafta bir sayı: manşet, kısa giriş ve haftanın haberleri. Sitede en yeni sayı açılır, eskiler arşivde kalır."
      />
      <ContentList
        entity="papers"
        basePath="/admin/papers"
        empty="Henüz sayı yok."
        items={rows.map((p) => ({
          id: p.id,
          title: p.title_tr || p.title_en,
          active: p.is_active,
          meta: [
            p.week_of,
            `${parseStories(p.items_tr).length} haber`,
            p.image_id ? "çizimli" : null,
          ]
            .filter(Boolean)
            .join(" · "),
        }))}
      />
    </>
  );
}

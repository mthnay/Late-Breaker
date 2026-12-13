import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { videoList } from "@/lib/corner";
import { parseVideo } from "@/lib/video";

export const metadata: Metadata = { title: "Videolar" };

const KIND: Record<string, string> = { youtube: "YouTube", vimeo: "Vimeo", instagram: "Instagram" };

export default async function AdminVideosPage() {
  await requireAdmin();
  const rows = await videoList();
  return (
    <>
      <ContentHeader
        title="Videolar"
        newHref="/admin/videos/new"
        newLabel="Yeni video"
        intro="F1 sayfasındaki video ve reels köşesi. Yalnızca YouTube, Vimeo ve Instagram bağlantıları eklenir; videolar kendi oynatıcılarıyla gösterilir, siteye kopyalanmaz."
      />
      <ContentList
        entity="videos"
        basePath="/admin/videos"
        empty="Henüz video yok."
        items={rows.map((v) => {
          const p = parseVideo(v.url);
          return { id: v.id, title: v.title_tr || v.title_en, active: v.is_active, meta: [v.published_on, p ? KIND[p.provider] + (p.vertical ? " · dikey" : "") : "geçersiz bağlantı"].join(" · ") };
        })}
      />
    </>
  );
}

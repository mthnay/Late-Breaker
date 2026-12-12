import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { posts } from "@/lib/posts";
import { isFuture } from "@/lib/time";

export const metadata: Metadata = { title: "Haberler" };

const category = Object.fromEntries(POST_CATEGORY_OPTIONS);

export default async function AdminNewsPage() {
  await requireAdmin();
  const rows = await posts.list();
  return (
    <>
      <ContentHeader
        title="Haberler"
        newHref="/admin/news/new"
        newLabel="Yeni haber"
        intro="Yarış raporları, takım ve akademi duyuruları. Yayın tarihi ileride olan haberler o tarihte kendiliğinden yayına girer."
      />
      <ContentList
        entity="posts"
        basePath="/admin/news"
        empty="Henüz haber yok."
        items={rows.map((p) => ({
          id: p.id,
          title: p.title_tr,
          imageId: p.image_id,
          active: p.is_active,
          meta: `${category[p.category]} · ${formatDate(p.published_at)}`,
          badges: [
            ...(p.is_featured ? ["Manşet"] : []),
            ...(isFuture(p.published_at) ? ["Zamanlanmış"] : []),
          ],
        }))}
      />
    </>
  );
}

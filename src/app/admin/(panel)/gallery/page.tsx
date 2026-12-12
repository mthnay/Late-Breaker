import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { listAlbumsWithCounts } from "@/lib/gallery";

export const metadata: Metadata = { title: "Galeri" };

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "UTC" });

export default async function AdminGalleryPage() {
  await requireAdmin();
  const rows = await listAlbumsWithCounts();
  return (
    <>
      <ContentHeader
        title="Galeri"
        newHref="/admin/gallery/new"
        newLabel="Yeni albüm"
        intro="Yarış ve pist günü fotoğraf albümleri. Bir etkinliğe bağlanan albüm o etkinliğin sayfasında da görünür. Fotoğrafı olmayan albümler sitede gösterilmez."
      />
      <ContentList
        entity="albums"
        basePath="/admin/gallery"
        empty="Henüz albüm yok."
        items={rows.map((a) => ({
          id: a.id,
          title: a.title_tr,
          imageId: a.cover,
          active: a.is_active,
          meta: `${fmt.format(new Date(`${a.taken_on}T00:00:00Z`))} · ${a.photo_count} fotoğraf`,
        }))}
      />
    </>
  );
}

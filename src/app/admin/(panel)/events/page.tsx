import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { EVENT_KIND_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { listEventsWithCounts } from "@/lib/events";
import { formatDate } from "@/lib/format";
import { isFuture } from "@/lib/time";

export const metadata: Metadata = { title: "Takvim & sonuçlar" };

const kind = Object.fromEntries(EVENT_KIND_OPTIONS);

export default async function AdminEventsPage() {
  await requireAdmin();
  const rows = await listEventsWithCounts();
  return (
    <>
      <ContentHeader
        title="Takvim & sonuçlar"
        newHref="/admin/events/new"
        newLabel="Yeni etkinlik"
        intro="Yarışlar, pist günleri ve eğitimler. Yarış bittikten sonra etkinliği açıp sonuçları girin; puan durumu ve takım istatistikleri otomatik güncellenir."
      />
      <ContentList
        entity="events"
        basePath="/admin/events"
        empty="Henüz etkinlik yok."
        items={rows.map((e) => ({
          id: e.id,
          title: e.title_tr,
          imageId: e.image_id,
          active: e.is_active,
          meta: [kind[e.kind], formatDate(e.starts_at), e.venue].filter(Boolean).join(" · "),
          badges: [
            isFuture(e.ends_at ?? e.starts_at) ? "Yaklaşan" : "Geçmiş",
            ...(e.result_count ? [`${e.result_count} sonuç`] : []),
          ],
        }))}
      />
    </>
  );
}

import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { gossipList } from "@/lib/corner";

export const metadata: Metadata = { title: "Dedikodu köşesi" };

export default async function AdminGossipPage() {
  await requireAdmin();
  const rows = await gossipList();
  return (
    <>
      <ContentHeader
        title="Dedikodu köşesi"
        newHref="/admin/gossip/new"
        newLabel="Yeni söylenti"
        intro="Sitede göz kırpan gözle açılan gizli köşe. Ziyaretçi önce 'bunlar doğrulanmamış söylentilerdir' uyarısını onaylar. Her yazının kaynağı zorunludur."
      />
      <ContentList
        entity="gossip"
        basePath="/admin/gossip"
        empty="Henüz söylenti yok."
        items={rows.map((g) => ({ id: g.id, title: g.title_tr || g.title_en, active: g.is_active, meta: [g.published_on, g.source_name].filter(Boolean).join(" · ") }))}
      />
    </>
  );
}

import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { SPONSOR_TIER_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { sponsors } from "@/lib/sponsors";

export const metadata: Metadata = { title: "Sponsorlar" };

const tier = Object.fromEntries(SPONSOR_TIER_OPTIONS);

export default async function AdminSponsorsPage() {
  await requireAdmin();
  const rows = await sponsors.list();
  return (
    <>
      <ContentHeader
        title="Sponsorlar"
        newHref="/admin/sponsors/new"
        newLabel="Yeni sponsor"
        intro="Logolar ana sayfadaki kayan şeritte ve sponsorluk bölümünde seviyelerine göre sıralanır."
      />
      <ContentList
        entity="sponsors"
        basePath="/admin/sponsors"
        empty="Henüz sponsor yok."
        items={rows.map((s) => ({
          id: s.id,
          title: s.name,
          imageId: s.logo_id,
          active: s.is_active,
          meta: [tier[s.tier], s.url, `sıra ${s.sort_order}`].filter(Boolean).join(" · "),
        }))}
      />
    </>
  );
}

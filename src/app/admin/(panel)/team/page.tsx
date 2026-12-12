import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { drivers } from "@/lib/drivers";

export const metadata: Metadata = { title: "Takım" };

export default async function AdminTeamPage() {
  await requireAdmin();
  const rows = await drivers.list();
  return (
    <>
      <ContentHeader
        title="Takım"
        newHref="/admin/team/new"
        newLabel="Yeni sporcu"
        intro="Takımın motosiklet ve otomobil sporcuları. Sonuç girerken bu listeden seçilen sporcuların istatistikleri profillerinde otomatik görünür."
      />
      <ContentList
        entity="drivers"
        basePath="/admin/team"
        empty="Henüz sporcu yok."
        thumbClass="size-12"
        items={rows.map((d) => ({
          id: d.id,
          title: `${d.number !== null ? `#${d.number} ` : ""}${d.first_name} ${d.last_name}`,
          imageId: d.image_id,
          active: d.is_active,
          meta: [d.discipline === "moto" ? "Motosiklet" : "Otomobil", d.role_tr, d.vehicle, `sıra ${d.sort_order}`].filter(Boolean).join(" · "),
        }))}
      />
    </>
  );
}

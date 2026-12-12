import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { DISCIPLINE_OPTIONS, label } from "@/lib/admin-options";
import { athletes } from "@/lib/athletes";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Takip edilen sporcular" };

export default async function AdminAthletesPage() {
  await requireAdmin();
  const rows = await athletes.list();
  return (
    <>
      <ContentHeader
        title="Takip edilen sporcular"
        newHref="/admin/athletes/new"
        newLabel="Yeni sporcu"
        intro="Türkiye'den ve dünyadan takip ettiğimiz sporcular. Takım kadrosundan ayrıdır; sitede 'takımımızın üyesi değildir' notuyla gösterilir."
      />
      <ContentList
        entity="athletes"
        basePath="/admin/athletes"
        empty="Henüz sporcu yok."
        items={rows.map((a) => ({
          id: a.id,
          title: a.name,
          active: a.is_active,
          meta: [label(DISCIPLINE_OPTIONS, a.discipline), a.series, a.team_name, a.checked_on && `kontrol ${a.checked_on}`]
            .filter(Boolean)
            .join(" · "),
        }))}
      />
    </>
  );
}

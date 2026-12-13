import type { Metadata } from "next";
import AthleteForm from "@/components/admin/AthleteForm";
import { BackLink } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { MOTO_ENABLED } from "@/lib/features";

export const metadata: Metadata = { title: "Yeni sporcu" };

export default async function NewAthletePage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/athletes">Takip edilen sporcular</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni sporcu</h1>
      <AthleteForm
        initial={{
          slug: "",
          name: "",
          nationality: "TR",
          discipline: MOTO_ENABLED ? "moto" : "auto",
          series: "",
          team_name: "",
          number: null,
          note_tr: "",
          note_en: "",
          source_url: "",
          checked_on: null,
          is_active: true,
          sort_order: 100,
        }}
      />
    </>
  );
}

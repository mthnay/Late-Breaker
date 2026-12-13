import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import RiderForm from "@/components/admin/RiderForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Sporcu ekle" };

export default async function NewRiderPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/riders">Sporcular</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Sporcu ekle</h1>
      <RiderForm
        initial={{
          motogp_id: null, slug: "", name: "", nationality: "TR", series: "", team_name: "", number: null, birth_date: null,
          birth_place: "", photo_id: null, photo_credit: "", bio_tr: "", bio_en: "", wins: "", seasons: "", is_active: true, sort_order: 0,
        }}
      />
    </>
  );
}

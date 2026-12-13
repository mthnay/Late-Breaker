import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import RiderForm from "@/components/admin/RiderForm";
import { requireAdmin } from "@/lib/auth";
import { getRiderByMotoGPId, motoGPRiderInfo } from "@/lib/riders";

export const metadata: Metadata = { title: "Sporcuyu düzenle" };

export default async function EditMotoGPRiderPage({ params }: PageProps<"/admin/riders/motogp/[motogpId]">) {
  await requireAdmin();
  const motogpId = Number((await params).motogpId);
  if (!Number.isInteger(motogpId)) notFound();
  const [info, row] = await Promise.all([motoGPRiderInfo(motogpId), getRiderByMotoGPId(motogpId)]);
  if (!info && !row) notFound();
  const name = info?.name ?? row!.name;
  return (
    <>
      <BackLink href="/admin/riders">Sporcular</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{name}</h1>
      <RiderForm
        initial={{
          id: row?.id ?? null,
          motogp_id: motogpId,
          slug: info?.slug ?? row!.slug,
          name,
          nationality: info?.nationality ?? row!.nationality,
          series: info?.series ?? row!.series,
          team_name: info?.team ?? row!.team_name,
          number: info?.number ?? row?.number ?? null,
          birth_date: null,
          birth_place: "",
          photo_id: row?.photo_id ?? null,
          photo_credit: row?.photo_credit ?? "",
          bio_tr: row?.bio_tr ?? "",
          bio_en: row?.bio_en ?? "",
          wins: "",
          seasons: "",
          is_active: row?.is_active ?? true,
          sort_order: row?.sort_order ?? 0,
        }}
      />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AthleteForm from "@/components/admin/AthleteForm";
import { BackLink } from "@/components/admin/ContentList";
import { athletes } from "@/lib/athletes";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Sporcuyu düzenle" };

export default async function EditAthletePage({ params }: PageProps<"/admin/athletes/[id]">) {
  await requireAdmin();
  const athlete = await athletes.get(Number((await params).id));
  if (!athlete) notFound();
  return (
    <>
      <BackLink href="/admin/athletes">Takip edilen sporcular</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{athlete.name}</h1>
      <AthleteForm initial={athlete} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import SponsorForm from "@/components/admin/SponsorForm";
import { requireAdmin } from "@/lib/auth";
import { sponsors } from "@/lib/sponsors";

export const metadata: Metadata = { title: "Sponsoru düzenle" };

export default async function EditSponsorPage({ params }: PageProps<"/admin/sponsors/[id]">) {
  await requireAdmin();
  const sponsor = await sponsors.get(Number((await params).id));
  if (!sponsor) notFound();
  return (
    <>
      <BackLink href="/admin/sponsors">Sponsorlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{sponsor.name}</h1>
      <SponsorForm initial={sponsor} />
    </>
  );
}

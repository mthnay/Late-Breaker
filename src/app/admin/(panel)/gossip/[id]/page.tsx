import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { GossipForm } from "@/components/admin/CornerForms";
import { requireAdmin } from "@/lib/auth";
import { gossipGet } from "@/lib/corner";

export const metadata: Metadata = { title: "Söylentiyi düzenle" };

export default async function EditGossipPage({ params }: PageProps<"/admin/gossip/[id]">) {
  await requireAdmin();
  const row = await gossipGet(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/gossip">Dedikodu köşesi</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.title_tr || row.title_en}</h1>
      <GossipForm initial={row} />
    </>
  );
}

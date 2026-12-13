import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { GossipForm } from "@/components/admin/CornerForms";
import { requireAdmin } from "@/lib/auth";
import { todayIstanbul } from "@/lib/ads";

export const metadata: Metadata = { title: "Yeni söylenti" };

export default async function NewGossipPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/gossip">Dedikodu köşesi</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni söylenti</h1>
      <GossipForm initial={{ title_tr: "", title_en: "", body_tr: "", body_en: "", source_name: "", source_url: "", published_on: todayIstanbul(), is_active: true }} />
    </>
  );
}

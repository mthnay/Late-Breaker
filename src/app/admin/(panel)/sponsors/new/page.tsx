import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import SponsorForm from "@/components/admin/SponsorForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni sponsor" };

export default async function NewSponsorPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/sponsors">Sponsorlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni sponsor</h1>
      <SponsorForm initial={{ name: "", url: "", tier: "partner", logo_id: null, is_active: true, sort_order: 100 }} />
    </>
  );
}

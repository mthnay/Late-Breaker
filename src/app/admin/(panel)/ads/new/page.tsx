import type { Metadata } from "next";
import AdForm from "@/components/admin/AdForm";
import { BackLink } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni reklam" };

export default async function NewAdPage() {
  await requireAdmin("admin");
  return (
    <>
      <BackLink href="/admin/ads">Reklamlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni reklam</h1>
      <AdForm
        initial={{ name: "", placement: "home", image_id: null, image_mobile_id: null, url: "", alt_tr: "", alt_en: "", lang: "all", starts_on: null, ends_on: null, weight: 1, is_active: true, sort_order: 0 }}
      />
    </>
  );
}

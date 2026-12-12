import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import PackageForm from "@/components/admin/PackageForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni sponsorluk paketi" };

export default async function NewPackagePage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/sponsors">Sponsorlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni sponsorluk paketi</h1>
      <PackageForm
        initial={{ name_tr: "", name_en: "", price_tr: "", price_en: "", benefits_tr: "", benefits_en: "", is_featured: false, sort_order: 100, is_active: true }}
      />
    </>
  );
}

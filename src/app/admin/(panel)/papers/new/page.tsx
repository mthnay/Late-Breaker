import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { PaperForm } from "@/components/admin/CornerForms";
import { todayIstanbul } from "@/lib/ads";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni gazete sayısı" };

export default async function NewPaperPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/papers">Haftalık gazete</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">
        Yeni sayı
      </h1>
      <PaperForm
        initial={{
          week_of: todayIstanbul(),
          title_tr: "",
          title_en: "",
          lead_tr: "",
          lead_en: "",
          items_tr: "",
          items_en: "",
          image_id: null,
          is_active: true,
        }}
      />
    </>
  );
}

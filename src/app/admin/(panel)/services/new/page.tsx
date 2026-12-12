import type { Metadata } from "next";
import Link from "next/link";
import ServiceForm from "@/components/admin/ServiceForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni hizmet" };

export default async function NewServicePage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/services" className="text-sm text-slate-500 hover:text-slate-900">
        ← Hizmetler
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni hizmet</h1>
      <ServiceForm
        initial={{
          slug: "",
          icon: "web",
          sort_order: 100,
          is_active: true,
          title_tr: "",
          title_en: "",
          summary_tr: "",
          summary_en: "",
          features_tr: [],
          features_en: [],
        }}
      />
    </>
  );
}

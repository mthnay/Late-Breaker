import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import DriverForm from "@/components/admin/DriverForm";
import { requireAdmin } from "@/lib/auth";
import { MOTO_ENABLED } from "@/lib/features";

export const metadata: Metadata = { title: "Yeni sporcu" };

export default async function NewDriverPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/team">Takım</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni sporcu</h1>
      <DriverForm
        initial={{
          slug: "",
          first_name: "",
          last_name: "",
          number: null,
          nationality: "TR",
          discipline: MOTO_ENABLED ? "moto" : "auto",
          role_tr: "",
          role_en: "",
          vehicle: "",
          bio_tr: "",
          bio_en: "",
          instagram: "",
          image_id: null,
          is_active: true,
          sort_order: 100,
        }}
      />
    </>
  );
}

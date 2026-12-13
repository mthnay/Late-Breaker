import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { BulletinForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { toLocalInput } from "@/lib/time";

export const metadata: Metadata = { title: "Yeni sayı" };

export default async function NewBulletinPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/bulletins">Üye bülteni</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni sayı</h1>
      <BulletinForm
        initial={{ slug: "", title_tr: "", title_en: "", summary_tr: "", summary_en: "", body_tr: "", body_en: "", published_at: toLocalInput(new Date()), is_active: true }}
      />
    </>
  );
}

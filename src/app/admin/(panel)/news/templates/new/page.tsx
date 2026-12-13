import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import TemplateForm from "@/components/admin/TemplateForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni şablon" };

export default async function NewTemplatePage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/news/templates">Şablonlar</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni şablon</h1>
      <TemplateForm
        initial={{ name: "", description: "", category: "race", sort_order: 50, title_tr: "", title_en: "", excerpt_tr: "", excerpt_en: "", body_tr: "", body_en: "" }}
      />
    </>
  );
}

import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { QuizDriverForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Teste pilot ekle" };

export default async function NewQuizDriverPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/quiz">F1 testi</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Teste pilot ekle</h1>
      <QuizDriverForm initial={{ driver_id: "", sort_order: 100, is_active: true, name: "", team: "", profile: "", blurb_tr: "", blurb_en: "" }} />
    </>
  );
}

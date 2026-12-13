import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { QuizQuestionForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni test sorusu" };

export default async function NewQuizQuestionPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/quiz">F1 testi</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni soru</h1>
      <QuizQuestionForm initial={{ sort_order: 100, is_active: true, question_tr: "", question_en: "", answers: "" }} />
    </>
  );
}

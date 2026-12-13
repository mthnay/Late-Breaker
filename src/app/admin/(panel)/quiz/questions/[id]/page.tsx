import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { QuizQuestionForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { formatAnswers } from "@/lib/quiz";
import { quizQuestions } from "@/lib/quiz-data";

export const metadata: Metadata = { title: "Test sorusunu düzenle" };

export default async function EditQuizQuestionPage({ params }: PageProps<"/admin/quiz/questions/[id]">) {
  await requireAdmin();
  const row = await quizQuestions.get(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/quiz">F1 testi</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.question_tr || row.question_en}</h1>
      <QuizQuestionForm initial={{ ...row, answers: formatAnswers(row.answers) }} />
    </>
  );
}

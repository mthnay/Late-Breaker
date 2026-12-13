import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import { QuizDriverForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { formatPoints } from "@/lib/quiz";
import { quizDrivers } from "@/lib/quiz-data";

export const metadata: Metadata = { title: "Test pilotunu düzenle" };

export default async function EditQuizDriverPage({ params }: PageProps<"/admin/quiz/drivers/[id]">) {
  await requireAdmin();
  const row = await quizDrivers.get(Number((await params).id));
  if (!row) notFound();
  return (
    <>
      <BackLink href="/admin/quiz">F1 testi</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{row.name}</h1>
      <QuizDriverForm initial={{ ...row, profile: formatPoints(row.profile) }} />
    </>
  );
}

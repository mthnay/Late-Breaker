import type { Metadata } from "next";
import Link from "next/link";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { formatPoints } from "@/lib/quiz";
import { quizDrivers, quizQuestions } from "@/lib/quiz-data";

export const metadata: Metadata = { title: "F1 testi" };

export default async function AdminQuizPage() {
  await requireAdmin();
  const [drivers, questions] = await Promise.all([quizDrivers.list(), quizQuestions.list()]);
  return (
    <>
      <ContentHeader
        title="“Hangi F1 pilotusun?” testi"
        intro="F1 → Oyna sayfasındaki eğlence testi. Her cevap birkaç özelliğe puan ekler; toplamı en çok benzeyen pilot sonuç olur. Pilot ya da soru yoksa test sitede gösterilmez."
      />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Sorular</h2>
        <Link href="/admin/quiz/questions/new" className="btn-primary">
          + Yeni soru
        </Link>
      </div>
      <ContentList
        entity="quizQuestions"
        basePath="/admin/quiz/questions"
        empty="Henüz soru yok."
        items={questions.map((q) => ({
          id: q.id,
          title: q.question_tr || q.question_en,
          active: q.is_active,
          meta: `${q.answers.length} cevap · sıra ${q.sort_order}`,
        }))}
      />
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Sonuç pilotları</h2>
        <Link href="/admin/quiz/drivers/new" className="btn-primary">
          + Yeni pilot
        </Link>
      </div>
      <ContentList
        entity="quizDrivers"
        basePath="/admin/quiz/drivers"
        empty="Henüz pilot yok."
        items={drivers.map((d) => ({
          id: d.id,
          title: d.name,
          active: d.is_active,
          meta: [d.team, formatPoints(d.profile)].filter(Boolean).join(" · "),
        }))}
      />
    </>
  );
}

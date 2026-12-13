import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { F1Nav } from "@/components/f1";
import { DriverQuiz, ReactionGame } from "@/components/games";
import { PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { getQuiz } from "@/lib/quiz-data";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/f1/play">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.play.title,
    description: dict.play.subtitle,
    alternates: alternatesFor(lang, "/f1/play"),
  };
}

export default async function F1PlayPage({
  params,
}: PageProps<"/[lang]/f1/play">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.play;
  return (
    <>
      <PageHero eyebrow="Formula 1" title={t.title} subtitle={t.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="play" />
      <div className="container-page space-y-20 py-12">
        <Suspense fallback={<div className="h-72 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <QuizSection lang={lang} dict={dict} />
        </Suspense>
        <section aria-labelledby="reaction-title">
          <h2 id="reaction-title" className="display mb-6 text-4xl sm:text-5xl">
            {t.reaction.title}
          </h2>
          <ReactionGame labels={t.reaction} />
        </section>
      </div>
    </>
  );
}

async function QuizSection({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.play;
  const quiz = await load("quiz", getQuiz, { drivers: [], questions: [] });
  if (quiz.drivers.length === 0 || quiz.questions.length === 0) return null;
  return (
    <section aria-labelledby="quiz-title">
      <h2 id="quiz-title" className="display mb-6 text-4xl sm:text-5xl">
        {t.quiz.title}
      </h2>
      <DriverQuiz lang={lang} labels={t.quiz} quiz={quiz} />
    </section>
  );
}

import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { crud } from "./crud";
import { query } from "./db";
import type { AnswerRow, Points, Quiz } from "./quiz";

/** The "Which F1 driver are you?" quiz (db/migrations/019_content_to_db.sql), edited in /admin/quiz. */

export const QUIZ_TAG = "quiz";

export type QuizDriverRow = {
  id: number;
  driver_id: string;
  sort_order: number;
  is_active: boolean;
  name: string;
  team: string;
  profile: Points;
  blurb_tr: string;
  blurb_en: string;
  updated_at: Date;
};
export type QuizDriverInput = Omit<QuizDriverRow, "id" | "updated_at">;

export type QuizQuestionRow = {
  id: number;
  sort_order: number;
  is_active: boolean;
  question_tr: string;
  question_en: string;
  answers: AnswerRow[];
  updated_at: Date;
};
export type QuizQuestionInput = Omit<QuizQuestionRow, "id" | "updated_at">;

// JSONB columns are sent as JSON text; pg returns them parsed.
type DriverDbInput = Omit<QuizDriverInput, "profile"> & { profile: string };
type QuestionDbInput = Omit<QuizQuestionInput, "answers"> & { answers: string };

const driversTable = crud<QuizDriverRow, DriverDbInput>({
  table: "quiz_drivers",
  columns: ["driver_id", "sort_order", "is_active", "name", "team", "profile", "blurb_tr", "blurb_en"],
  orderBy: "sort_order, id",
});
const questionsTable = crud<QuizQuestionRow, QuestionDbInput>({
  table: "quiz_questions",
  columns: ["sort_order", "is_active", "question_tr", "question_en", "answers"],
  orderBy: "sort_order, id",
});

const driverDb = (i: QuizDriverInput): DriverDbInput => ({ ...i, profile: JSON.stringify(i.profile) });
const questionDb = (i: QuizQuestionInput): QuestionDbInput => ({ ...i, answers: JSON.stringify(i.answers) });

export const quizDrivers = {
  ...driversTable,
  create: (i: QuizDriverInput) => driversTable.create(driverDb(i)),
  update: (id: number, i: QuizDriverInput) => driversTable.update(id, driverDb(i)),
};
export const quizQuestions = {
  ...questionsTable,
  create: (i: QuizQuestionInput) => questionsTable.create(questionDb(i)),
  update: (id: number, i: QuizQuestionInput) => questionsTable.update(id, questionDb(i)),
};

async function cachedQuiz(): Promise<Quiz> {
  "use cache";
  cacheTag(QUIZ_TAG);
  cacheLife("days");
  const [d, q] = await Promise.all([
    query<QuizDriverRow>("SELECT * FROM quiz_drivers WHERE is_active ORDER BY sort_order, id"),
    query<QuizQuestionRow>("SELECT * FROM quiz_questions WHERE is_active ORDER BY sort_order, id"),
  ]);
  return {
    drivers: d.rows.map((r) => ({
      id: r.driver_id,
      name: r.name,
      team: r.team,
      profile: r.profile,
      blurb: { tr: r.blurb_tr || r.blurb_en, en: r.blurb_en || r.blurb_tr },
    })),
    questions: q.rows.map((r) => ({
      q: { tr: r.question_tr || r.question_en, en: r.question_en || r.question_tr },
      answers: r.answers.map((a) => ({ text: { tr: a.tr, en: a.en }, points: a.points })),
    })),
  };
}

/** Active quiz content. Request-time (the build needs no database), then cached. */
export async function getQuiz(): Promise<Quiz> {
  await connection();
  return cachedQuiz();
}

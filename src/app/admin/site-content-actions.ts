"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { checked, checkLength, int, isUniqueViolation, text } from "@/lib/admin-form";
import { requireAdmin } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import { BULLETINS_TAG, bulletinsRepo, type BulletinInput } from "@/lib/bulletins";
import { SLUG_RE } from "@/lib/contact";
import { LEGAL_KINDS, type LegalKind } from "@/lib/legal-format";
import { LEGAL_TAG, saveLegalDoc, type LegalInput } from "@/lib/legal";
import { parseAnswers, parsePoints } from "@/lib/quiz";
import { QUIZ_TAG, quizDrivers, quizQuestions, type QuizDriverInput, type QuizQuestionInput } from "@/lib/quiz-data";
import { parseMatchWords } from "@/lib/series-format";
import { SERIES_TAG, seriesRepo, type SeriesInput } from "@/lib/series";
import { fromLocalInput } from "@/lib/time";
import type { ContentFormState } from "./content-actions";

/** Panel actions for content that used to live in the code: series, the F1 quiz and the legal pages. */

type Errors = Record<string, string | undefined>;
const hasErrors = (e: Errors) => Object.values(e).some(Boolean);
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const PATH_RE = /^\/[a-z0-9/-]*$/;
const DRIVER_ID_RE = /^[a-z0-9_]{2,60}$/;

function failed(err: unknown, what: string, values: Record<string, unknown>, uniqueField: string, uniqueMsg: string): ContentFormState {
  if (isUniqueViolation(err)) return { errors: { [uniqueField]: uniqueMsg }, values };
  console.error(`[admin] save ${what} failed`, err);
  return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
}

/* ---------- Series ---------- */

export async function saveSeriesAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await seriesRepo.get(id))) return { errors: { form: "Seri bulunamadı." } };
  const matchText = text(fd, "match_words");
  const input: SeriesInput = {
    slug: text(fd, "slug").toLowerCase(),
    sort_order: int(fd, "sort_order"),
    is_active: checked(fd, "is_active"),
    name_tr: text(fd, "name_tr"),
    name_en: text(fd, "name_en"),
    short_name: text(fd, "short_name"),
    color: text(fd, "color"),
    live_path: text(fd, "live_path"),
    match_words: parseMatchWords(matchText),
    blurb_tr: text(fd, "blurb_tr"),
    blurb_en: text(fd, "blurb_en"),
  };
  const values = { ...input, match_words: matchText, id };
  const errors: Errors = {};
  if (!SLUG_RE.test(input.slug) || input.slug.length > 40) errors.slug = "Sadece küçük harf, rakam ve tire kullanın (ör. ralli).";
  checkLength(errors, input, ["name_tr", "short_name"], 1, 60);
  checkLength(errors, input, ["name_en"], 0, 60);
  checkLength(errors, input, ["blurb_tr", "blurb_en"], 0, 300);
  if (!COLOR_RE.test(input.color)) errors.color = "Renk #rrggbb biçiminde olmalı (ör. #e10600).";
  if (input.live_path && (!PATH_RE.test(input.live_path) || input.live_path.length > 60)) errors.live_path = "Sitedeki bir yol yazın (ör. /f1) ya da boş bırakın.";
  if (input.match_words.length > 20 || input.match_words.some((w) => w.length > 40)) errors.match_words = "En fazla 20 kelime, her biri en fazla 40 karakter.";
  if (hasErrors(errors)) return { errors, values };
  try {
    if (id) await seriesRepo.update(id, input);
    else await seriesRepo.create(input);
  } catch (err) {
    return failed(err, "series", values, "slug", "Bu kısa ad zaten kullanılıyor.");
  }
  updateTag(SERIES_TAG);
  redirect("/admin/series");
}

/* ---------- Quiz ---------- */

export async function saveQuizDriverAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await quizDrivers.get(id))) return { errors: { form: "Kayıt bulunamadı." } };
  const profileText = text(fd, "profile");
  const profile = parsePoints(profileText);
  const input: QuizDriverInput = {
    driver_id: text(fd, "driver_id").toLowerCase(),
    sort_order: int(fd, "sort_order"),
    is_active: checked(fd, "is_active"),
    name: text(fd, "name"),
    team: text(fd, "team").toLowerCase(),
    profile: profile ?? {},
    blurb_tr: text(fd, "blurb_tr"),
    blurb_en: text(fd, "blurb_en"),
  };
  const values = { ...input, profile: profileText, id };
  const errors: Errors = {};
  if (!DRIVER_ID_RE.test(input.driver_id)) errors.driver_id = "F1 pilot kimliği: küçük harf, rakam ve alt çizgi (ör. max_verstappen).";
  if (input.team && !DRIVER_ID_RE.test(input.team)) errors.team = "Takım kimliği: küçük harf ve alt çizgi (ör. red_bull).";
  checkLength(errors, input, ["name"], 2, 80);
  checkLength(errors, input, ["blurb_tr"], 10, 400);
  checkLength(errors, input, ["blurb_en"], 0, 400);
  if (!profile || Object.keys(profile).length === 0) errors.profile = 'Özellik puanlarını "attack:3, grit:2" biçiminde yazın (1–5).';
  if (hasErrors(errors)) return { errors, values };
  try {
    if (id) await quizDrivers.update(id, input);
    else await quizDrivers.create(input);
  } catch (err) {
    return failed(err, "quiz driver", values, "driver_id", "Bu pilot zaten testte var.");
  }
  updateTag(QUIZ_TAG);
  redirect("/admin/quiz");
}

export async function saveQuizQuestionAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await quizQuestions.get(id))) return { errors: { form: "Kayıt bulunamadı." } };
  const answersText = text(fd, "answers");
  const parsed = parseAnswers(answersText);
  const input: QuizQuestionInput = {
    sort_order: int(fd, "sort_order"),
    is_active: checked(fd, "is_active"),
    question_tr: text(fd, "question_tr"),
    question_en: text(fd, "question_en"),
    answers: "answers" in parsed ? parsed.answers : [],
  };
  const values = { ...input, answers: answersText, id };
  const errors: Errors = {};
  checkLength(errors, input, ["question_tr", "question_en"], 5, 200);
  if ("error" in parsed) errors.answers = parsed.error;
  if (hasErrors(errors)) return { errors, values };
  try {
    if (id) await quizQuestions.update(id, input);
    else await quizQuestions.create(input);
  } catch (err) {
    return failed(err, "quiz question", values, "form", "Kaydedilemedi.");
  }
  updateTag(QUIZ_TAG);
  redirect("/admin/quiz");
}

/* ---------- Legal pages ---------- */

export type LegalFormState = ContentFormState & { saved?: boolean };

export async function saveLegalAction(_prev: LegalFormState, fd: FormData): Promise<LegalFormState> {
  await requireAdmin("admin");
  const kind = text(fd, "kind") as LegalKind;
  if (!LEGAL_KINDS.includes(kind)) return { errors: { form: "Bilinmeyen sayfa." } };
  const input: LegalInput = {
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    intro_tr: text(fd, "intro_tr"),
    intro_en: text(fd, "intro_en"),
    body_tr: text(fd, "body_tr"),
    body_en: text(fd, "body_en"),
  };
  const values = { ...input, kind };
  const errors: Errors = {};
  checkLength(errors, input, ["title_tr", "title_en"], 2, 120);
  checkLength(errors, input, ["intro_tr", "intro_en"], 0, 2000);
  checkLength(errors, input, ["body_tr", "body_en"], 20, 50000);
  if (hasErrors(errors)) return { errors, values };
  try {
    await saveLegalDoc(kind, input);
  } catch (err) {
    console.error("[admin] save legal page failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  updateTag(LEGAL_TAG);
  await logFromSession("Yasal metni kaydetti", kind === "privacy" ? "Gizlilik / KVKK" : "Çerez politikası");
  return { saved: true, values };
}

/* ---------- Members' bulletin ---------- */

export async function saveBulletinAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await bulletinsRepo.get(id))) return { errors: { form: "Sayı bulunamadı." } };
  const when = text(fd, "published_at");
  const published = fromLocalInput(when);
  const input: BulletinInput = {
    slug: text(fd, "slug").toLowerCase(),
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    summary_tr: text(fd, "summary_tr"),
    summary_en: text(fd, "summary_en"),
    body_tr: text(fd, "body_tr"),
    body_en: text(fd, "body_en"),
    published_at: published ?? new Date(),
    is_active: checked(fd, "is_active"),
  };
  const values = { ...input, published_at: when, id };
  const errors: Errors = {};
  if (!SLUG_RE.test(input.slug) || input.slug.length > 80) errors.slug = "Sadece küçük harf, rakam ve tire kullanın (ör. bahreyn-oncesi).";
  checkLength(errors, input, ["title_tr"], 1, 160);
  checkLength(errors, input, ["title_en"], 0, 160);
  checkLength(errors, input, ["summary_tr", "summary_en"], 0, 400);
  checkLength(errors, input, ["body_tr"], 1, 50000);
  checkLength(errors, input, ["body_en"], 0, 50000);
  if (!published) errors.published_at = "Geçerli bir tarih ve saat seçin.";
  if (hasErrors(errors)) return { errors, values };
  try {
    if (id) await bulletinsRepo.update(id, input);
    else await bulletinsRepo.create(input);
  } catch (err) {
    return failed(err, "bulletin", values, "slug", "Bu kısa ad zaten kullanılıyor.");
  }
  updateTag(BULLETINS_TAG);
  redirect("/admin/bulletins");
}

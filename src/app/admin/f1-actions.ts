"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { checkLength, commitImage, discardImage, takeImage, text, URL_RE } from "@/lib/admin-form";
import { requireAdmin } from "@/lib/auth";
import { F1_DRIVER_ID_RE, F1_NOTES_TAG, f1Notes, getF1NoteFresh, type F1NoteInput } from "@/lib/f1-notes";
import { parseVideo } from "@/lib/video";
import type { ContentFormState } from "./content-actions";

/** Saves the editor-written extras of one F1 driver page. The driver's facts come from the live data. */
export async function saveF1NoteAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const driverId = text(fd, "driver_id");
  if (!F1_DRIVER_ID_RE.test(driverId)) return { errors: { form: "Geçersiz sürücü." } };
  const existing = await getF1NoteFresh(driverId);

  const input: F1NoteInput = {
    driver_id: driverId,
    photo_id: existing?.photo_id ?? null,
    photo_credit: text(fd, "photo_credit"),
    bio_tr: text(fd, "bio_tr"),
    bio_en: text(fd, "bio_en"),
    highlight_tr: text(fd, "highlight_tr"),
    highlight_en: text(fd, "highlight_en"),
    news_title_tr: text(fd, "news_title_tr"),
    news_title_en: text(fd, "news_title_en"),
    news_url: text(fd, "news_url"),
    press_title_tr: text(fd, "press_title_tr"),
    press_title_en: text(fd, "press_title_en"),
    press_url: text(fd, "press_url"),
    press_date: text(fd, "press_date") || null,
    video_url: text(fd, "video_url"),
    junior_series: text(fd, "junior_series"),
  };
  const values = { ...input };

  const errors: Record<string, string | undefined> = {};
  checkLength(errors, input, ["photo_credit", "highlight_tr", "highlight_en"], 0, 200);
  checkLength(errors, input, ["news_title_tr", "news_title_en", "press_title_tr", "press_title_en"], 0, 200);
  checkLength(errors, input, ["news_url", "press_url", "video_url"], 0, 500);
  checkLength(errors, input, ["bio_tr", "bio_en"], 0, 5000);
  checkLength(errors, input, ["junior_series"], 0, 5000);
  for (const k of ["news_url", "press_url"] as const) {
    if (input[k] && !URL_RE.test(input[k])) errors[k] = "http(s):// ile başlayan bir adres girin.";
  }
  if (input.video_url && !parseVideo(input.video_url)) errors.video_url = "YouTube ya da Vimeo bağlantısı girin.";
  if (input.press_date && !/^\d{4}-\d{2}-\d{2}$/.test(input.press_date)) errors.press_date = "Geçerli bir tarih seçin.";
  if (Object.values(errors).some(Boolean)) return { errors, values };

  const image = await takeImage(fd, "image", input.photo_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previous = input.photo_id;
  input.photo_id = image.id;
  if (input.photo_id && !input.photo_credit) {
    await discardImage(previous, input.photo_id);
    return { errors: { photo_credit: "Fotoğrafın kaynağını / sahibini yazın." }, values: { ...values, photo_id: previous } };
  }

  try {
    if (existing) await f1Notes.update(existing.id, input);
    else await f1Notes.create(input);
  } catch (err) {
    await discardImage(previous, input.photo_id);
    console.error("[admin] save f1 note failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  await commitImage(previous, input.photo_id);
  updateTag(F1_NOTES_TAG);
  redirect("/admin/f1-drivers");
}

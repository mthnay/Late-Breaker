"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { checked, checkLength, commitImage, discardImage, takeImage, text, URL_RE } from "@/lib/admin-form";
import { CORNER_TAG, gossip, gossipGet, videoGet, videos, type GossipInput, type VideoInput } from "@/lib/corner";
import { requireAdmin } from "@/lib/auth";
import {
  F1_CIRCUIT_RE,
  F1_DRIVER_ID_RE,
  F1_NOTES_TAG,
  f1CircuitNotes,
  f1Notes,
  getCircuitNoteFresh,
  getF1NoteFresh,
  parseHotspots,
  type F1CircuitNoteInput,
  type F1NoteInput,
} from "@/lib/f1-notes";
import { PAPER_TAG, paperGet, papers, type PaperInput } from "@/lib/paper";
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

/** Saves a circuit's introduction and hot spots. The circuit's history comes from the live data. */
export async function saveF1CircuitNoteAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const circuitId = text(fd, "circuit_id");
  if (!F1_CIRCUIT_RE.test(circuitId)) return { errors: { form: "Geçersiz pist." } };
  const existing = await getCircuitNoteFresh(circuitId);
  const input: F1CircuitNoteInput = {
    circuit_id: circuitId,
    intro_tr: text(fd, "intro_tr"),
    intro_en: text(fd, "intro_en"),
    hotspots: text(fd, "hotspots"),
  };
  const errors: Record<string, string | undefined> = {};
  checkLength(errors, input, ["intro_tr", "intro_en"], 0, 5000);
  checkLength(errors, input, ["hotspots"], 0, 5000);
  const lines = input.hotspots.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length !== parseHotspots(input.hotspots).length) {
    errors.hotspots = "Her satır: Ad | 0–100 arası konum | Türkçe açıklama | İngilizce açıklama";
  }
  if (Object.values(errors).some(Boolean)) return { errors, values: input };
  try {
    if (existing) await f1CircuitNotes.update(existing.id, input);
    else await f1CircuitNotes.create(input);
  } catch (err) {
    console.error("[admin] save f1 circuit note failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values: input };
  }
  updateTag(F1_NOTES_TAG);
  redirect("/admin/f1-circuits");
}

/* ---------- Gossip corner and videos ---------- */

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function saveGossipAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await gossipGet(id))) return { errors: { form: "Kayıt bulunamadı." } };
  const input: GossipInput = {
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    body_tr: text(fd, "body_tr"),
    body_en: text(fd, "body_en"),
    source_name: text(fd, "source_name"),
    source_url: text(fd, "source_url"),
    published_on: text(fd, "published_on"),
    is_active: checked(fd, "is_active"),
  };
  const values = { ...input, id };
  const errors: Record<string, string | undefined> = {};
  checkLength(errors, input, ["title_tr"], 3, 200);
  checkLength(errors, input, ["title_en", "source_name"], 0, 200);
  checkLength(errors, input, ["body_tr", "body_en"], 0, 3000);
  // A rumour always names where it came from.
  if (!URL_RE.test(input.source_url)) errors.source_url = "Söylentinin kaynağını http(s):// ile başlayan bir adresle yazın.";
  if (!DAY_RE.test(input.published_on)) errors.published_on = "Geçerli bir tarih seçin.";
  if (Object.values(errors).some(Boolean)) return { errors, values };
  try {
    if (id) await gossip.update(id, input);
    else await gossip.create(input);
  } catch (err) {
    console.error("[admin] save gossip failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  updateTag(CORNER_TAG);
  redirect("/admin/gossip");
}

export async function saveVideoAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await videoGet(id))) return { errors: { form: "Kayıt bulunamadı." } };
  const input: VideoInput = {
    url: text(fd, "url"),
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    published_on: text(fd, "published_on"),
    is_active: checked(fd, "is_active"),
  };
  const values = { ...input, id };
  const errors: Record<string, string | undefined> = {};
  if (!parseVideo(input.url)) errors.url = "YouTube (video ya da Shorts), Vimeo ya da Instagram (gönderi / Reels) bağlantısı girin.";
  checkLength(errors, input, ["title_tr"], 2, 200);
  checkLength(errors, input, ["title_en"], 0, 200);
  if (!DAY_RE.test(input.published_on)) errors.published_on = "Geçerli bir tarih seçin.";
  if (Object.values(errors).some(Boolean)) return { errors, values };
  try {
    if (id) await videos.update(id, input);
    else await videos.create(input);
  } catch (err) {
    console.error("[admin] save video failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  updateTag(CORNER_TAG);
  redirect("/admin/videos");
}

/** Saves one issue of the weekly newspaper corner (with its optional illustration). */
export async function savePaperAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await paperGet(id) : null;
  if (id && !existing) return { errors: { form: "Kayıt bulunamadı." } };
  const input: PaperInput = {
    week_of: text(fd, "week_of"),
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    lead_tr: text(fd, "lead_tr"),
    lead_en: text(fd, "lead_en"),
    items_tr: text(fd, "items_tr"),
    items_en: text(fd, "items_en"),
    image_id: existing?.image_id ?? null,
    is_active: checked(fd, "is_active"),
  };
  const values = { ...input, id };
  const errors: Record<string, string | undefined> = {};
  checkLength(errors, input, ["title_tr"], 3, 160);
  checkLength(errors, input, ["title_en"], 0, 160);
  checkLength(errors, input, ["lead_tr", "lead_en"], 0, 1000);
  checkLength(errors, input, ["items_tr", "items_en"], 0, 6000);
  if (!DAY_RE.test(input.week_of)) errors.week_of = "Geçerli bir tarih seçin.";
  if (Object.values(errors).some(Boolean)) return { errors, values };

  const image = await takeImage(fd, "image", input.image_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previous = input.image_id;
  input.image_id = image.id;
  try {
    if (id) await papers.update(id, input);
    else await papers.create(input);
  } catch (err) {
    await discardImage(previous, input.image_id);
    console.error("[admin] save paper failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  await commitImage(previous, input.image_id);
  updateTag(PAPER_TAG);
  redirect("/admin/papers");
}

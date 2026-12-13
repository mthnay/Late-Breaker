"use server";

import { promoteWaitlist } from "@/lib/registration-jobs";
import { revalidatePath, updateTag } from "next/cache";
import { getSettingsFresh } from "@/lib/settings";
import { redirect } from "next/navigation";
import {
  checked,
  checkLength,
  commitImage,
  deleteAllMedia,
  discardImage,
  int,
  isUniqueViolation,
  takeImage,
  text,
  URL_RE,
} from "@/lib/admin-form";
import { ADS_TAG, ads, isAdLang, isAdPlacement, type AdInput } from "@/lib/ads";
import { ATHLETES_TAG, athletes, type AthleteInput } from "@/lib/athletes";
import { requireAdmin } from "@/lib/auth";
import { SLUG_RE } from "@/lib/contact";
import { DRIVERS_TAG, drivers, isDiscipline, type DriverInput } from "@/lib/drivers";
import {
  EVENTS_TAG,
  events,
  isEventDiscipline,
  isEventKind,
  isResultStatus,
  isSessionKind,
  saveEventWithResults,
  type EventInput,
  type ResultInput,
  type SessionInput,
} from "@/lib/events";
import { GALLERY_TAG, addPhoto, albums, removePhoto, updatePhotos, type AlbumInput } from "@/lib/gallery";
import { saveImage } from "@/lib/media";
import { RIDERS_TAG, getRiderByMotoGPId, motoGPRiderInfo, riders, type RiderInput } from "@/lib/riders";
import { POSTS_TAG, isPostCategory, posts, type PostInput } from "@/lib/posts";
import { SPONSORS_TAG, isSponsorTier, packages, sponsors, type PackageInput, type SponsorInput } from "@/lib/sponsors";
import { fromLocalInput } from "@/lib/time";
import { parseVideo } from "@/lib/video";

export type ContentFormState = {
  errors?: Record<string, string | undefined>;
  /** What was submitted, so the form keeps the user's input after a failed save. */
  values?: Record<string, unknown>;
};

type Errors = Record<string, string | undefined>;
const hasErrors = (e: Errors) => Object.values(e).some(Boolean);
const SLUG_MSG = "Sadece küçük harf, rakam ve tire kullanın (ör. istanbul-park-1-ayak).";

function checkSlug(errors: Errors, slug: string) {
  if (!SLUG_RE.test(slug) || slug.length > 80) errors.slug = SLUG_MSG;
}

const saveFailed = (err: unknown, what: string, values: Record<string, unknown>): ContentFormState => {
  if (isUniqueViolation(err)) return { errors: { slug: "Bu kısa ad zaten kullanılıyor." }, values };
  console.error(`[admin] save ${what} failed`, err);
  return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
};

/* ---------- News ---------- */

export async function savePostAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await posts.get(id) : null;
  if (id && !existing) return { errors: { form: "Haber bulunamadı." } };

  const publishedRaw = text(fd, "published_at");
  const published = fromLocalInput(publishedRaw);
  const category = text(fd, "category");
  const input: PostInput = {
    slug: text(fd, "slug").toLowerCase(),
    category: isPostCategory(category) ? category : "general",
    published_at: published ?? new Date(),
    image_id: existing?.image_id ?? null,
    is_active: checked(fd, "is_active"),
    is_featured: checked(fd, "is_featured"),
    video_url: text(fd, "video_url"),
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    excerpt_tr: text(fd, "excerpt_tr"),
    excerpt_en: text(fd, "excerpt_en"),
    body_tr: text(fd, "body_tr"),
    body_en: text(fd, "body_en"),
  };
  const values = { ...input, id, published_at: publishedRaw };

  const errors: Errors = {};
  checkSlug(errors, input.slug);
  if (!published) errors.published_at = "Tarih ve saat seçin.";
  checkLength(errors, input, ["title_tr", "title_en"], 2, 140);
  checkLength(errors, input, ["excerpt_tr", "excerpt_en"], 10, 400);
  if (input.video_url && !parseVideo(input.video_url)) errors.video_url = "YouTube veya Vimeo video bağlantısı girin.";
  checkLength(errors, input, ["body_tr", "body_en"], 0, 20000);
  if (hasErrors(errors)) return { errors, values };

  const image = await takeImage(fd, "image", input.image_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previous = input.image_id;
  input.image_id = image.id;

  try {
    if (id) await posts.update(id, input);
    else await posts.create(input);
  } catch (err) {
    await discardImage(previous, input.image_id);
    return saveFailed(err, "post", values);
  }
  await commitImage(previous, input.image_id);
  updateTag(POSTS_TAG);
  redirect("/admin/news");
}

/* ---------- Riders / drivers ---------- */

export async function saveDriverAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await drivers.get(id) : null;
  if (id && !existing) return { errors: { form: "Sporcu bulunamadı." } };

  const discipline = text(fd, "discipline");
  const numberRaw = text(fd, "number");
  const input: DriverInput = {
    slug: text(fd, "slug").toLowerCase(),
    first_name: text(fd, "first_name"),
    last_name: text(fd, "last_name"),
    number: numberRaw ? Number(numberRaw) : null,
    nationality: text(fd, "nationality").toUpperCase() || "TR",
    discipline: isDiscipline(discipline) ? discipline : "moto",
    role_tr: text(fd, "role_tr"),
    role_en: text(fd, "role_en"),
    vehicle: text(fd, "vehicle"),
    bio_tr: text(fd, "bio_tr"),
    bio_en: text(fd, "bio_en"),
    instagram: text(fd, "instagram"),
    image_id: existing?.image_id ?? null,
    is_active: checked(fd, "is_active"),
    sort_order: int(fd, "sort_order"),
  };
  const values = { ...input, id };

  const errors: Errors = {};
  checkSlug(errors, input.slug);
  checkLength(errors, input, ["first_name", "last_name"], 1, 60);
  checkLength(errors, input, ["role_tr", "role_en", "vehicle"], 0, 80);
  checkLength(errors, input, ["bio_tr", "bio_en"], 0, 5000);
  if (input.number !== null && (!Number.isInteger(input.number) || input.number < 0 || input.number > 999)) {
    errors.number = "0–999 arası bir numara girin.";
  }
  if (!/^[A-Z]{2}$/.test(input.nationality)) errors.nationality = "İki harfli ülke kodu girin (ör. TR).";
  if (input.instagram && !/^https:\/\/(www\.)?instagram\.com\/[^\s]+$/.test(input.instagram)) {
    errors.instagram = "https://instagram.com/... biçiminde girin.";
  }
  if (hasErrors(errors)) return { errors, values };

  const image = await takeImage(fd, "image", input.image_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previous = input.image_id;
  input.image_id = image.id;

  try {
    if (id) await drivers.update(id, input);
    else await drivers.create(input);
  } catch (err) {
    await discardImage(previous, input.image_id);
    return saveFailed(err, "driver", values);
  }
  await commitImage(previous, input.image_id);
  updateTag(DRIVERS_TAG);
  redirect("/admin/team");
}

/* ---------- Events and results ---------- */

function parseResults(raw: string, errors: Errors): ResultInput[] {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    errors.results = "Sonuçlar okunamadı.";
    return [];
  }
  if (!Array.isArray(rows) || rows.length > 300) {
    errors.results = "En fazla 300 sonuç satırı girilebilir.";
    return [];
  }
  const out: ResultInput[] = [];
  for (const [i, r] of rows.entries()) {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const s = (k: string, max = 80) => String(o[k] ?? "").trim().slice(0, max);
    const num = (k: string) => (String(o[k] ?? "").trim() === "" ? null : Number(o[k]));
    const row: ResultInput = {
      driver_id: num("driver_id"),
      driver_name: s("driver_name"),
      team_name: s("team_name"),
      class: s("class", 60),
      position: num("position"),
      status: isResultStatus(o.status) ? o.status : "finished",
      time_text: s("time_text", 40),
      points: num("points") ?? 0,
    };
    // Fully empty rows are ignored.
    if (row.driver_id === null && !row.driver_name && row.position === null && !row.time_text) continue;
    const line = `Satır ${i + 1}: `;
    if (row.driver_id !== null && !Number.isInteger(row.driver_id)) errors.results = `${line}geçersiz sporcu.`;
    else if (row.driver_id === null && row.driver_name.length < 2) errors.results = `${line}bir takım sporcusu seçin ya da isim yazın.`;
    else if (row.position !== null && (!Number.isInteger(row.position) || row.position < 1 || row.position > 999))
      errors.results = `${line}sıra 1–999 arası olmalı.`;
    else if (!Number.isFinite(row.points) || Math.abs(row.points) > 1000) errors.results = `${line}puan geçersiz.`;
    if (row.driver_id !== null) row.driver_name = "";
    out.push(row);
  }
  return out;
}

type SessionDraft = { kind: string; label_tr: string; label_en: string; starts_at: string; ends_at: string };

function parseSessions(raw: string, errors: Errors): { sessions: SessionInput[]; drafts: SessionDraft[] } {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    errors.sessions = "Seanslar okunamadı.";
    return { sessions: [], drafts: [] };
  }
  if (!Array.isArray(rows) || rows.length > 40) {
    errors.sessions = "En fazla 40 seans girilebilir.";
    return { sessions: [], drafts: [] };
  }
  const sessions: SessionInput[] = [];
  const drafts: SessionDraft[] = [];
  for (const [i, r] of rows.entries()) {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const s = (k: string, max = 60) => String(o[k] ?? "").trim().slice(0, max);
    const draft = { kind: isSessionKind(o.kind) ? o.kind : "other", label_tr: s("label_tr"), label_en: s("label_en"), starts_at: s("starts_at", 16), ends_at: s("ends_at", 16) };
    if (!draft.starts_at && !draft.ends_at && !draft.label_tr && !draft.label_en) continue;
    drafts.push(draft);
    const starts = fromLocalInput(draft.starts_at);
    const ends = draft.ends_at ? fromLocalInput(draft.ends_at) : null;
    const line = `Seans ${i + 1}: `;
    if (!starts) errors.sessions = `${line}başlangıç saatini girin.`;
    else if (draft.ends_at && !ends) errors.sessions = `${line}bitiş saati geçersiz.`;
    else if (ends && ends < starts) errors.sessions = `${line}bitiş, başlangıçtan önce olamaz.`;
    else sessions.push({ kind: draft.kind as SessionInput["kind"], label_tr: draft.label_tr, label_en: draft.label_en, starts_at: starts, ends_at: ends });
  }
  return { sessions, drafts };
}

/** Optional whole number within [min, max]; empty → null, out of range → error. */
function optionalInt(fd: FormData, key: string, min: number, max: number, errors: Errors) {
  const raw = text(fd, key);
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    errors[key] = `${min}–${max} arası bir tam sayı girin.`;
    return null;
  }
  return n;
}

export async function saveEventAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await events.get(id) : null;
  if (id && !existing) return { errors: { form: "Etkinlik bulunamadı." } };

  const startsRaw = text(fd, "starts_at");
  const endsRaw = text(fd, "ends_at");
  const startsAt = fromLocalInput(startsRaw);
  const endsAt = endsRaw ? fromLocalInput(endsRaw) : null;
  const kind = text(fd, "kind");
  const discipline = text(fd, "discipline");
  const errors: Errors = {};
  const input: EventInput = {
    slug: text(fd, "slug").toLowerCase(),
    kind: isEventKind(kind) ? kind : "race",
    discipline: isEventDiscipline(discipline) ? discipline : "moto",
    starts_at: startsAt ?? new Date(),
    ends_at: endsAt,
    venue: text(fd, "venue"),
    city: text(fd, "city"),
    country: text(fd, "country").toUpperCase() || "TR",
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    summary_tr: text(fd, "summary_tr"),
    summary_en: text(fd, "summary_en"),
    body_tr: text(fd, "body_tr"),
    body_en: text(fd, "body_en"),
    registration_url: text(fd, "registration_url"),
    image_id: existing?.image_id ?? null,
    track_length_m: optionalInt(fd, "track_length_m", 100, 100000, errors),
    track_turns: optionalInt(fd, "track_turns", 1, 200, errors),
    laps: optionalInt(fd, "laps", 1, 2000, errors),
    broadcast_tr: text(fd, "broadcast_tr"),
    broadcast_en: text(fd, "broadcast_en"),
    stream_url: text(fd, "stream_url"),
    reg_open: checked(fd, "reg_open"),
    reg_capacity: optionalInt(fd, "reg_capacity", 1, 10000, errors),
    reg_price: optionalInt(fd, "reg_price", 0, 10000000, errors),
    reg_deadline: text(fd, "reg_deadline") ? fromLocalInput(text(fd, "reg_deadline")) : null,
    is_active: checked(fd, "is_active"),
  };
  const results = parseResults(text(fd, "results"), errors);
  const { sessions, drafts } = parseSessions(text(fd, "sessions"), errors);
  const values = {
    ...input,
    id,
    starts_at: startsRaw,
    ends_at: endsRaw,
    track_length_m: text(fd, "track_length_m"),
    track_turns: text(fd, "track_turns"),
    laps: text(fd, "laps"),
    reg_capacity: text(fd, "reg_capacity"),
    reg_price: text(fd, "reg_price"),
    reg_deadline: text(fd, "reg_deadline"),
    results,
    sessions: drafts,
  };

  checkSlug(errors, input.slug);
  if (!startsAt) errors.starts_at = "Başlangıç tarih ve saatini seçin.";
  if (endsRaw && !endsAt) errors.ends_at = "Geçerli bir tarih seçin.";
  else if (startsAt && endsAt && endsAt < startsAt) errors.ends_at = "Bitiş, başlangıçtan önce olamaz.";
  checkLength(errors, input, ["title_tr", "title_en"], 2, 140);
  checkLength(errors, input, ["summary_tr", "summary_en"], 0, 400);
  checkLength(errors, input, ["body_tr", "body_en"], 0, 20000);
  checkLength(errors, input, ["venue", "city"], 0, 120);
  if (!/^[A-Z]{2}$/.test(input.country)) errors.country = "İki harfli ülke kodu girin (ör. TR).";
  if (input.registration_url && !URL_RE.test(input.registration_url)) errors.registration_url = "http(s):// ile başlayan bir adres girin.";
  if (input.stream_url && !URL_RE.test(input.stream_url)) errors.stream_url = "http(s):// ile başlayan bir adres girin.";
  checkLength(errors, input, ["broadcast_tr", "broadcast_en"], 0, 160);
  if (text(fd, "reg_deadline") && !input.reg_deadline) errors.reg_deadline = "Geçerli bir tarih seçin.";
  else if (input.reg_deadline && startsAt && input.reg_deadline > startsAt) errors.reg_deadline = "Son kayıt tarihi etkinlik başlangıcından sonra olamaz.";
  if (input.reg_open && input.reg_price) {
    const { bank_iban } = await getSettingsFresh();
    if (!bank_iban) errors.reg_price = "Ücretli kayıt için önce Ayarlar → Kayıt ve ödeme bölümüne IBAN girin.";
  }
  if (hasErrors(errors)) return { errors, values };

  const image = await takeImage(fd, "image", input.image_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previous = input.image_id;
  input.image_id = image.id;

  try {
    await saveEventWithResults(id, input, results, sessions);
  } catch (err) {
    await discardImage(previous, input.image_id);
    if ((err as { code?: string }).code === "23503") return { errors: { results: "Seçilen sporculardan biri artık yok." }, values };
    return saveFailed(err, "event", values);
  }
  await commitImage(previous, input.image_id);
  // A larger (or removed) capacity may free places for the waitlist.
  if (id) await promoteWaitlist(id);
  updateTag(EVENTS_TAG);
  redirect("/admin/events");
}

/* ---------- Sponsors ---------- */

export async function saveSponsorAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await sponsors.get(id) : null;
  if (id && !existing) return { errors: { form: "Sponsor bulunamadı." } };

  const tier = text(fd, "tier");
  const input: SponsorInput = {
    name: text(fd, "name"),
    url: text(fd, "url"),
    tier: isSponsorTier(tier) ? tier : "partner",
    logo_id: existing?.logo_id ?? null,
    is_active: checked(fd, "is_active"),
    sort_order: int(fd, "sort_order"),
  };
  const values = { ...input, id };
  const errors: Errors = {};
  checkLength(errors, input, ["name"], 1, 80);
  if (input.url && !URL_RE.test(input.url)) errors.url = "http(s):// ile başlayan bir adres girin.";
  if (hasErrors(errors)) return { errors, values };

  const logo = await takeImage(fd, "logo", input.logo_id);
  if ("error" in logo) return { errors: { logo: logo.error }, values };
  const previous = input.logo_id;
  input.logo_id = logo.id;

  try {
    if (id) await sponsors.update(id, input);
    else await sponsors.create(input);
  } catch (err) {
    await discardImage(previous, input.logo_id);
    return saveFailed(err, "sponsor", values);
  }
  await commitImage(previous, input.logo_id);
  updateTag(SPONSORS_TAG);
  redirect("/admin/sponsors");
}

/* ---------- Sponsorship packages ---------- */

export async function savePackageAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await packages.get(id))) return { errors: { form: "Paket bulunamadı." } };
  const input: PackageInput = {
    name_tr: text(fd, "name_tr"),
    name_en: text(fd, "name_en"),
    price_tr: text(fd, "price_tr"),
    price_en: text(fd, "price_en"),
    benefits_tr: text(fd, "benefits_tr"),
    benefits_en: text(fd, "benefits_en"),
    is_featured: checked(fd, "is_featured"),
    sort_order: int(fd, "sort_order"),
    is_active: checked(fd, "is_active"),
  };
  const values = { ...input, id };
  const errors: Errors = {};
  checkLength(errors, input, ["name_tr", "name_en"], 2, 60);
  checkLength(errors, input, ["price_tr", "price_en"], 0, 60);
  checkLength(errors, input, ["benefits_tr", "benefits_en"], 0, 2000);
  for (const k of ["benefits_tr", "benefits_en"] as const)
    if (input[k].split(/\r?\n/).filter((l) => l.trim()).length > 15) errors[k] = "En fazla 15 madde.";
  if (hasErrors(errors)) return { errors, values };
  try {
    if (id) await packages.update(id, input);
    else await packages.create(input);
  } catch (err) {
    return saveFailed(err, "package", values);
  }
  updateTag(SPONSORS_TAG);
  redirect("/admin/sponsors");
}

/* ---------- Athletes we follow (not team members) ---------- */

export async function saveAthleteAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await athletes.get(id))) return { errors: { form: "Sporcu bulunamadı." } };

  const discipline = text(fd, "discipline");
  const numberRaw = text(fd, "number");
  const input: AthleteInput = {
    slug: text(fd, "slug").toLowerCase(),
    name: text(fd, "name"),
    nationality: text(fd, "nationality").toUpperCase(),
    discipline: isDiscipline(discipline) ? discipline : "moto",
    series: text(fd, "series"),
    team_name: text(fd, "team_name"),
    number: numberRaw ? Number(numberRaw) : null,
    note_tr: text(fd, "note_tr"),
    note_en: text(fd, "note_en"),
    source_url: text(fd, "source_url"),
    checked_on: text(fd, "checked_on") || null,
    is_active: checked(fd, "is_active"),
    sort_order: int(fd, "sort_order"),
  };
  const values = { ...input, id };

  const errors: Errors = {};
  checkSlug(errors, input.slug);
  checkLength(errors, input, ["name"], 1, 80);
  checkLength(errors, input, ["series", "team_name"], 0, 100);
  checkLength(errors, input, ["note_tr", "note_en"], 0, 600);
  if (input.number !== null && (!Number.isInteger(input.number) || input.number < 0 || input.number > 999)) {
    errors.number = "0–999 arası bir numara girin.";
  }
  if (input.nationality && !/^[A-Z]{2}$/.test(input.nationality)) errors.nationality = "İki harfli ülke kodu girin (ör. TR).";
  if (input.source_url && !URL_RE.test(input.source_url)) errors.source_url = "http(s):// ile başlayan bir adres girin.";
  if (input.checked_on && !/^\d{4}-\d{2}-\d{2}$/.test(input.checked_on)) errors.checked_on = "Geçerli bir tarih seçin.";
  if (hasErrors(errors)) return { errors, values };

  try {
    if (id) await athletes.update(id, input);
    else await athletes.create(input);
  } catch (err) {
    return saveFailed(err, "athlete", values);
  }
  updateTag(ATHLETES_TAG);
  redirect("/admin/athletes");
}

/* ---------- Riders page (MotoGP riders' photo/bio + riders added by hand) ---------- */

export async function saveRiderAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const motogpRaw = text(fd, "motogp_id");
  const motogpId = motogpRaw ? Number(motogpRaw) : null;
  const existing = id ? await riders.get(id) : motogpId !== null ? await getRiderByMotoGPId(motogpId) : null;
  if (id && !existing) return { errors: { form: "Sporcu bulunamadı." } };
  // A MotoGP rider's name, team and numbers come from the API; only the extras are saved here.
  const api = motogpId !== null ? await motoGPRiderInfo(motogpId) : null;
  if (motogpId !== null && !api && !existing) return { errors: { form: "Bu sporcu MotoGP listesinde bulunamadı." } };

  const numberRaw = text(fd, "number");
  const input: RiderInput = api || (existing && existing.motogp_id !== null)
    ? {
        slug: api?.slug ?? existing!.slug,
        motogp_id: motogpId ?? existing!.motogp_id,
        name: api?.name ?? existing!.name,
        nationality: api?.nationality ?? existing!.nationality,
        series: api?.series ?? existing!.series,
        team_name: api?.team ?? existing!.team_name,
        number: api?.number ?? existing!.number,
        birth_date: null,
        birth_place: "",
        photo_id: existing?.photo_id ?? null,
        photo_credit: text(fd, "photo_credit"),
        bio_tr: text(fd, "bio_tr"),
        bio_en: text(fd, "bio_en"),
        wins: "",
        seasons: "",
        is_active: checked(fd, "is_active"),
        sort_order: int(fd, "sort_order"),
      }
    : {
        slug: text(fd, "slug").toLowerCase(),
        motogp_id: null,
        name: text(fd, "name"),
        nationality: text(fd, "nationality").toUpperCase(),
        series: text(fd, "series"),
        team_name: text(fd, "team_name"),
        number: numberRaw ? Number(numberRaw) : null,
        birth_date: text(fd, "birth_date") || null,
        birth_place: text(fd, "birth_place"),
        photo_id: existing?.photo_id ?? null,
        photo_credit: text(fd, "photo_credit"),
        bio_tr: text(fd, "bio_tr"),
        bio_en: text(fd, "bio_en"),
        wins: text(fd, "wins"),
        seasons: text(fd, "seasons"),
        is_active: checked(fd, "is_active"),
        sort_order: int(fd, "sort_order"),
      };
  const values = { ...input, id: existing?.id ?? id };

  const errors: Errors = {};
  if (input.motogp_id === null) {
    checkSlug(errors, input.slug);
    checkLength(errors, input, ["name"], 2, 80);
    checkLength(errors, input, ["series", "team_name", "birth_place"], 0, 100);
    checkLength(errors, input, ["wins", "seasons"], 0, 20000);
    if (input.number !== null && (!Number.isInteger(input.number) || input.number < 0 || input.number > 999)) {
      errors.number = "0–999 arası bir numara girin.";
    }
    if (input.nationality && !/^[A-Z]{2}$/.test(input.nationality)) errors.nationality = "İki harfli ülke kodu girin (ör. TR).";
    if (input.birth_date && !/^\d{4}-\d{2}-\d{2}$/.test(input.birth_date)) errors.birth_date = "Geçerli bir tarih seçin.";
  }
  checkLength(errors, input, ["photo_credit"], 0, 160);
  checkLength(errors, input, ["bio_tr", "bio_en"], 0, 5000);
  if (hasErrors(errors)) return { errors, values };

  const image = await takeImage(fd, "image", input.photo_id);
  if ("error" in image) return { errors: { image: image.error }, values };
  const previous = input.photo_id;
  input.photo_id = image.id;
  if (input.photo_id && !input.photo_credit) {
    await discardImage(previous, input.photo_id);
    return { errors: { photo_credit: "Fotoğrafın kaynağını / sahibini yazın." }, values: { ...values, photo_id: previous } };
  }

  try {
    if (existing) await riders.update(existing.id, input);
    else await riders.create(input);
  } catch (err) {
    await discardImage(previous, input.photo_id);
    return saveFailed(err, "rider", values);
  }
  await commitImage(previous, input.photo_id);
  updateTag(RIDERS_TAG);
  redirect("/admin/riders");
}

/* ---------- Gallery ---------- */

export async function saveAlbumAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin();
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  if (id && !(await albums.get(id))) return { errors: { form: "Albüm bulunamadı." } };
  const eventRaw = text(fd, "event_id");
  const input: AlbumInput = {
    slug: text(fd, "slug").toLowerCase(),
    title_tr: text(fd, "title_tr"),
    title_en: text(fd, "title_en"),
    description_tr: text(fd, "description_tr"),
    description_en: text(fd, "description_en"),
    event_id: eventRaw ? Number(eventRaw) : null,
    taken_on: text(fd, "taken_on"),
    credit: text(fd, "credit"),
    is_active: checked(fd, "is_active"),
  };
  const values = { ...input, id, event_id: eventRaw };
  const errors: Errors = {};
  checkSlug(errors, input.slug);
  checkLength(errors, input, ["title_tr", "title_en"], 2, 120);
  checkLength(errors, input, ["description_tr", "description_en"], 0, 600);
  checkLength(errors, input, ["credit"], 0, 120);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.taken_on)) errors.taken_on = "Tarih seçin.";
  if (input.event_id !== null && !Number.isInteger(input.event_id)) errors.event_id = "Geçersiz etkinlik.";
  if (hasErrors(errors)) return { errors, values };
  let newId = id;
  try {
    if (id) await albums.update(id, input);
    else newId = await albums.create(input);
  } catch (err) {
    return saveFailed(err, "album", values);
  }
  updateTag(GALLERY_TAG);
  // A new album goes straight to its page, where photos are added.
  redirect(id ? "/admin/gallery" : `/admin/gallery/${newId}`);
}

export type UploadPhotoResult = { ok: true } | { ok: false; error: string };

/** Adds one photo (sent one by one by the uploader, so each request stays small). */
export async function uploadPhotoAction(fd: FormData): Promise<UploadPhotoResult> {
  await requireAdmin();
  const albumId = Number(fd.get("album_id"));
  if (!(await albums.get(albumId))) return { ok: false, error: "Albüm bulunamadı." };
  const photo = fd.get("photo");
  const thumb = fd.get("thumb");
  if (!(photo instanceof File) || photo.size === 0) return { ok: false, error: "Dosya yok." };
  const saved = await saveImage(photo);
  if ("error" in saved) return { ok: false, error: saved.error };
  let thumbId: string | null = null;
  if (thumb instanceof File && thumb.size > 0) {
    const t = await saveImage(thumb);
    if (!("error" in t)) thumbId = t.id;
  }
  const dim = (k: string) => Math.max(0, Math.min(20000, Math.round(Number(fd.get(k)) || 0)));
  try {
    await addPhoto(albumId, { media_id: saved.id, thumb_id: thumbId, width: dim("width"), height: dim("height") });
  } catch (err) {
    await deleteAllMedia([saved.id, thumbId].filter((v): v is string => !!v));
    console.error("[admin] add photo failed", err);
    return { ok: false, error: "Kaydedilemedi." };
  }
  updateTag(GALLERY_TAG);
  return { ok: true };
}

export async function savePhotosAction(fd: FormData) {
  await requireAdmin();
  const albumId = Number(fd.get("album_id"));
  const ids = fd.getAll("photo_id").map(Number).filter(Number.isInteger);
  const cover = Number(fd.get("cover"));
  await updatePhotos(
    albumId,
    ids.map((id) => ({
      id,
      caption_tr: text(fd, `caption_tr_${id}`).slice(0, 200),
      caption_en: text(fd, `caption_en_${id}`).slice(0, 200),
      sort_order: int(fd, `sort_${id}`),
    })),
    Number.isInteger(cover) && ids.includes(cover) ? cover : null,
  );
  updateTag(GALLERY_TAG);
  revalidatePath(`/admin/gallery/${albumId}`);
}

/** Bound per photo in the admin (deletePhotoAction.bind(null, albumId, photoId)). */
export async function deletePhotoAction(albumId: number, photoId: number) {
  await requireAdmin();
  await deleteAllMedia(await removePhoto(Number(albumId), Number(photoId)));
  updateTag(GALLERY_TAG);
  revalidatePath(`/admin/gallery/${albumId}`);
}

/* ---------- Ads (admins only) ---------- */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function saveAdAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  await requireAdmin("admin");
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const existing = id ? await ads.get(id) : null;
  if (id && !existing) return { errors: { form: "Reklam bulunamadı." } };

  const placement = text(fd, "placement");
  const lang = text(fd, "lang");
  const input: AdInput = {
    name: text(fd, "name"),
    placement: isAdPlacement(placement) ? placement : "home",
    image_id: existing?.image_id ?? null,
    image_mobile_id: existing?.image_mobile_id ?? null,
    url: text(fd, "url"),
    alt_tr: text(fd, "alt_tr"),
    alt_en: text(fd, "alt_en"),
    lang: isAdLang(lang) ? lang : "all",
    starts_on: text(fd, "starts_on") || null,
    ends_on: text(fd, "ends_on") || null,
    weight: Math.min(10, Math.max(1, int(fd, "weight") || 1)),
    is_active: checked(fd, "is_active"),
    sort_order: 0,
  };
  const values = { ...input, id };

  const errors: Errors = {};
  checkLength(errors, input, ["name"], 2, 100);
  checkLength(errors, input, ["alt_tr"], 2, 200);
  checkLength(errors, input, ["alt_en"], 0, 200);
  if (!URL_RE.test(input.url) || input.url.length > 500) errors.url = "http(s):// ile başlayan bir adres girin.";
  if (input.starts_on && !DATE_RE.test(input.starts_on)) errors.starts_on = "Geçerli bir tarih seçin.";
  if (input.ends_on && !DATE_RE.test(input.ends_on)) errors.ends_on = "Geçerli bir tarih seçin.";
  if (input.starts_on && input.ends_on && input.ends_on < input.starts_on) errors.ends_on = "Bitiş başlangıçtan önce olamaz.";
  if (hasErrors(errors)) return { errors, values };

  const desktop = await takeImage(fd, "image", input.image_id);
  if ("error" in desktop) return { errors: { image: desktop.error }, values };
  const mobile = await takeImage(fd, "image_mobile", input.image_mobile_id);
  if ("error" in mobile) {
    await discardImage(input.image_id, desktop.id);
    return { errors: { image_mobile: mobile.error }, values };
  }
  const prev = { image_id: input.image_id, image_mobile_id: input.image_mobile_id };
  input.image_id = desktop.id;
  input.image_mobile_id = mobile.id;
  const rollback = async () => {
    await discardImage(prev.image_id, input.image_id);
    await discardImage(prev.image_mobile_id, input.image_mobile_id);
  };
  if (!input.image_id) {
    await rollback();
    return { errors: { image: "Masaüstü banner görselini yükleyin." }, values: { ...values, ...prev } };
  }

  try {
    if (id) await ads.update(id, input);
    else await ads.create(input);
  } catch (err) {
    await rollback();
    return saveFailed(err, "ad", values);
  }
  await commitImage(prev.image_id, input.image_id);
  await commitImage(prev.image_mobile_id, input.image_mobile_id);
  updateTag(ADS_TAG);
  redirect("/admin/ads");
}

/* ---------- Shared list actions (publish/hide, delete) ---------- */

const ENTITIES = {
  posts: { repo: posts, tag: POSTS_TAG, path: "/admin/news" },
  drivers: { repo: drivers, tag: DRIVERS_TAG, path: "/admin/team" },
  events: { repo: events, tag: EVENTS_TAG, path: "/admin/events" },
  sponsors: { repo: sponsors, tag: SPONSORS_TAG, path: "/admin/sponsors" },
  packages: { repo: packages, tag: SPONSORS_TAG, path: "/admin/sponsors" },
  athletes: { repo: athletes, tag: ATHLETES_TAG, path: "/admin/athletes" },
  riders: { repo: riders, tag: RIDERS_TAG, path: "/admin/riders" },
  albums: { repo: albums, tag: GALLERY_TAG, path: "/admin/gallery" },
  ads: { repo: ads, tag: ADS_TAG, path: "/admin/ads", role: "admin" },
} as const;

function entityOf(fd: FormData) {
  const key = String(fd.get("entity"));
  if (!(key in ENTITIES)) throw new Error("Unknown entity");
  return ENTITIES[key as keyof typeof ENTITIES];
}

/** Some lists (ads) are for admins only; the rest are open to editors too. */
const roleOf = (e: ReturnType<typeof entityOf>) => ("role" in e ? e.role : undefined);

export async function toggleContentAction(fd: FormData) {
  await requireAdmin();
  const entity = entityOf(fd);
  await requireAdmin(roleOf(entity));
  const { repo, tag } = entity;
  await repo.setActive(Number(fd.get("id")), fd.get("active") === "true");
  updateTag(tag);
}

export async function deleteContentAction(fd: FormData) {
  await requireAdmin();
  const entity = entityOf(fd);
  await requireAdmin(roleOf(entity));
  const { repo, tag, path } = entity;
  await deleteAllMedia(await repo.remove(Number(fd.get("id"))));
  updateTag(tag);
  redirect(path);
}


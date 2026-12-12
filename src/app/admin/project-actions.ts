"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { SLUG_RE } from "@/lib/contact";
import { deleteMedia, saveImage } from "@/lib/media";
import {
  PROJECTS_TAG,
  createProject,
  deleteProject,
  getProjectById,
  setProjectActive,
  updateProject,
  type ProjectInput,
} from "@/lib/projects";

export type ProjectFormState = {
  errors?: Partial<Record<keyof ProjectInput | "image" | "form", string>>;
  values?: ProjectInput & { id?: number };
};

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function saveProjectAction(_prev: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  await requireAdmin();

  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const existing = id ? await getProjectById(id) : null;
  if (id && !existing) return { errors: { form: "Proje bulunamadı." } };

  const yearRaw = text(formData, "year");
  const input: ProjectInput = {
    slug: text(formData, "slug").toLowerCase(),
    client: text(formData, "client"),
    year: yearRaw ? Number(yearRaw) : null,
    url: text(formData, "url"),
    tags: text(formData, "tags").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 10),
    image_id: existing?.image_id ?? null,
    is_active: formData.get("is_active") === "on",
    is_featured: formData.get("is_featured") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0) || 0,
    title_tr: text(formData, "title_tr"),
    title_en: text(formData, "title_en"),
    summary_tr: text(formData, "summary_tr"),
    summary_en: text(formData, "summary_en"),
    body_tr: text(formData, "body_tr"),
    body_en: text(formData, "body_en"),
  };
  const values = { ...input, id: id ?? undefined };

  const errors: NonNullable<ProjectFormState["errors"]> = {};
  if (!SLUG_RE.test(input.slug) || input.slug.length > 60) {
    errors.slug = "Sadece küçük harf, rakam ve tire kullanın (ör. ornek-magaza).";
  }
  if (input.year !== null && (!Number.isInteger(input.year) || input.year < 1990 || input.year > 2100)) {
    errors.year = "Geçerli bir yıl girin.";
  }
  if (input.url && !/^https?:\/\/[^\s]+\.[^\s]+$/.test(input.url)) errors.url = "http(s):// ile başlayan bir adres girin.";
  if (input.client.length > 120) errors.client = "En fazla 120 karakter.";
  for (const k of ["title_tr", "title_en"] as const) {
    if (input[k].length < 2 || input[k].length > 120) errors[k] = "2–120 karakter olmalı.";
  }
  for (const k of ["summary_tr", "summary_en"] as const) {
    if (input[k].length < 10 || input[k].length > 400) errors[k] = "10–400 karakter olmalı.";
  }
  for (const k of ["body_tr", "body_en"] as const) {
    if (input[k].length > 10000) errors[k] = "En fazla 10.000 karakter.";
  }
  if (Object.keys(errors).length) return { errors, values };

  // Image: new upload replaces the old one; the checkbox removes it.
  const file = formData.get("image");
  const oldImage = existing?.image_id ?? null;
  if (file instanceof File && file.size > 0) {
    const saved = await saveImage(file);
    if ("error" in saved) return { errors: { image: saved.error }, values };
    input.image_id = saved.id;
  } else if (formData.get("remove_image") === "on") {
    input.image_id = null;
  }

  try {
    if (id) await updateProject(id, input);
    else await createProject(input);
  } catch (err) {
    if (input.image_id && input.image_id !== oldImage) await deleteMedia(input.image_id);
    if ((err as { code?: string }).code === "23505") return { errors: { slug: "Bu kısa ad zaten kullanılıyor." }, values };
    console.error("[admin] save project failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }
  if (oldImage && oldImage !== input.image_id) await deleteMedia(oldImage);

  updateTag(PROJECTS_TAG);
  redirect("/admin/projects");
}

export async function toggleProjectAction(formData: FormData) {
  await requireAdmin();
  await setProjectActive(Number(formData.get("id")), formData.get("active") === "true");
  updateTag(PROJECTS_TAG);
}

export async function deleteProjectAction(formData: FormData) {
  await requireAdmin();
  const imageId = await deleteProject(Number(formData.get("id")));
  if (imageId) await deleteMedia(imageId);
  updateTag(PROJECTS_TAG);
  redirect("/admin/projects");
}

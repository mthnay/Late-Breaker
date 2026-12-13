"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { completeTwoFactor, login, logout, requireAdmin, ticketUser } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import { isFixedTopic, SLUG_RE } from "@/lib/contact";
import { isServiceIcon } from "@/lib/icons";
import { rateLimit } from "@/lib/rate-limit";
import { deleteRequest, isRequestStatus, setRequestStatus } from "@/lib/requests";
import {
  SERVICES_TAG,
  createService,
  deleteService,
  setServiceActive,
  updateService,
  type ServiceInput,
} from "@/lib/services";

/* ---------- Auth ---------- */

export type LoginState = { error?: string; username?: string; ticket?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`login:${ip}`, 10, 15 * 60_000).ok) {
    return { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." };
  }

  // Second step: the code from the authenticator app (or a recovery code).
  const ticket = String(formData.get("ticket") ?? "");
  if (ticket) {
    const uid = ticketUser(ticket);
    if (uid === null) return { error: "Süre doldu. Lütfen yeniden giriş yapın." };
    // Per account as well as per IP, so a code cannot be guessed from many addresses.
    if (!rateLimit(`2fa:${uid}`, 6, 15 * 60_000).ok) {
      return { error: "Çok fazla hatalı kod. 15 dakika sonra tekrar deneyin." };
    }
    const result = await completeTwoFactor(ticket, String(formData.get("code") ?? "").trim());
    if (result === "expired") return { error: "Süre doldu. Lütfen yeniden giriş yapın." };
    if (result === "invalid") return { error: "Kod hatalı ya da süresi geçmiş.", ticket };
    redirect(result === "recovery" ? "/admin/account?recovery=1" : "/admin");
  }

  const username = String(formData.get("username") ?? "");
  const result = await login(username, String(formData.get("password") ?? ""));
  if ("ticket" in result) return { ticket: result.ticket, username };
  if (!result.ok) return { error: "Kullanıcı adı veya şifre hatalı.", username };
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

/* ---------- Contact requests ---------- */

export async function setRequestStatusAction(formData: FormData) {
  await requireAdmin("admin");
  const id = String(formData.get("id"));
  const status = formData.get("status");
  if (!isRequestStatus(status)) return;
  await setRequestStatus(id, status);
  await logFromSession("Talep durumunu değiştirdi", `#${id}`, status);
  refresh();
}

export async function deleteRequestAction(formData: FormData) {
  await requireAdmin("admin");
  await deleteRequest(String(formData.get("id")));
  await logFromSession("Talebi sildi", `#${formData.get("id")}`);
  redirect("/admin/requests");
}

/* ---------- Services ---------- */

export type ServiceFormState = {
  errors?: Partial<Record<keyof ServiceInput | "form", string>>;
  /** What was submitted, so the form keeps the user's input after a failed save. */
  values?: ServiceInput & { id?: number };
};

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20);

export async function saveServiceAction(_prev: ServiceFormState, formData: FormData): Promise<ServiceFormState> {
  await requireAdmin();

  const idRaw = formData.get("id");
  const id = idRaw ? Number(idRaw) : null;
  const input: ServiceInput = {
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    icon: String(formData.get("icon") ?? "flag"),
    sort_order: Number(formData.get("sort_order") ?? 0) || 0,
    is_active: formData.get("is_active") === "on",
    title_tr: String(formData.get("title_tr") ?? "").trim(),
    title_en: String(formData.get("title_en") ?? "").trim(),
    summary_tr: String(formData.get("summary_tr") ?? "").trim(),
    summary_en: String(formData.get("summary_en") ?? "").trim(),
    features_tr: lines(formData.get("features_tr")),
    features_en: lines(formData.get("features_en")),
    price_tr: String(formData.get("price_tr") ?? "").trim(),
    price_en: String(formData.get("price_en") ?? "").trim(),
  };

  const errors: NonNullable<ServiceFormState["errors"]> = {};
  if (!SLUG_RE.test(input.slug) || input.slug.length > 60) {
    errors.slug = "Sadece küçük harf, rakam ve tire kullanın (ör. pist-gunu).";
  } else if (isFixedTopic(input.slug)) {
    errors.slug = "Bu kısa ad iletişim formunda ayrılmış; başka bir ad seçin.";
  }
  for (const key of ["price_tr", "price_en"] as const) {
    if (input[key].length > 60) errors[key] = "En fazla 60 karakter.";
  }
  if (!isServiceIcon(input.icon)) errors.icon = "Geçersiz ikon.";
  for (const key of ["title_tr", "title_en"] as const) {
    if (input[key].length < 2 || input[key].length > 120) errors[key] = "2–120 karakter olmalı.";
  }
  for (const key of ["summary_tr", "summary_en"] as const) {
    if (input[key].length < 10 || input[key].length > 400) errors[key] = "10–400 karakter olmalı.";
  }
  const values = { ...input, id: id ?? undefined };
  if (Object.keys(errors).length) return { errors, values };

  try {
    if (id) await updateService(id, input);
    else await createService(input);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return { errors: { slug: "Bu kısa ad zaten kullanılıyor." }, values };
    console.error("[admin] save service failed", err);
    return { errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." }, values };
  }

  updateTag(SERVICES_TAG);
  redirect("/admin/services");
}

export async function toggleServiceAction(formData: FormData) {
  await requireAdmin();
  await setServiceActive(Number(formData.get("id")), formData.get("active") === "true");
  updateTag(SERVICES_TAG);
}

export async function deleteServiceAction(formData: FormData) {
  await requireAdmin();
  await deleteService(Number(formData.get("id")));
  updateTag(SERVICES_TAG);
  redirect("/admin/services");
}

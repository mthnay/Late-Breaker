"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { logActivity } from "@/lib/activity";
import { checkLength, text } from "@/lib/admin-form";
import { requireAdmin } from "@/lib/auth";
import {
  AUDIENCE_INFO,
  cancelCampaign,
  createCampaign,
  deleteDraft,
  getCampaign,
  isAudience,
  processCampaign,
  sendTest,
  startCampaign,
  updateCampaign,
  type CampaignInput,
} from "@/lib/campaigns";
import { smtpConfigured } from "@/lib/mailer";
import { validEmail } from "@/lib/member-rules";
import type { ContentFormState } from "./content-actions";

/** Panel e-mails: admins only, and every send is logged. */

type Errors = Record<string, string | undefined>;

export async function saveCampaignAction(_prev: ContentFormState, fd: FormData): Promise<ContentFormState> {
  const admin = await requireAdmin("admin");
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const audience = String(fd.get("audience"));
  const input: CampaignInput = {
    audience: isAudience(audience) ? audience : "newsletter",
    subject_tr: text(fd, "subject_tr"),
    subject_en: text(fd, "subject_en"),
    body_tr: text(fd, "body_tr"),
    body_en: text(fd, "body_en"),
  };
  const values = { ...input, id };
  const errors: Errors = {};
  if (!isAudience(audience)) errors.audience = "Bir alıcı grubu seçin.";
  checkLength(errors, input, ["subject_tr"], 1, 200);
  checkLength(errors, input, ["subject_en"], 0, 200);
  checkLength(errors, input, ["body_tr"], 1, 50000);
  checkLength(errors, input, ["body_en"], 0, 50000);
  if (!!input.subject_en !== !!input.body_en) errors[input.subject_en ? "body_en" : "subject_en"] = "İngilizce sürüm için konu ve metni birlikte yazın ya da ikisini de boş bırakın.";
  if (Object.values(errors).some(Boolean)) return { errors, values };

  let saved = id;
  if (id) {
    if (!(await updateCampaign(id, input))) return { errors: { form: "Bu e-posta artık taslak değil; düzenlenemez." }, values };
  } else {
    saved = await createCampaign(input, admin.username);
    await logActivity(admin, "E-posta taslağı oluşturdu", input.subject_tr, AUDIENCE_INFO[input.audience].label);
  }
  revalidatePath("/admin/campaigns");
  redirect(`/admin/campaigns/${saved}?done=saved`);
}

export type TestState = { ok?: boolean; error?: string };

export async function testCampaignAction(_prev: TestState, fd: FormData): Promise<TestState> {
  const admin = await requireAdmin("admin");
  const c = await getCampaign(Number(fd.get("id")));
  if (!c) return { error: "E-posta bulunamadı." };
  if (!smtpConfigured()) return { error: "SMTP ayarlı değil." };
  const to = String(fd.get("to") ?? "").trim().toLowerCase();
  if (!validEmail(to)) return { error: "Geçerli bir adres yazın." };
  try {
    await sendTest(c, to, fd.get("locale") === "en" ? "en" : "tr");
  } catch (err) {
    return { error: `Gönderilemedi: ${(err as Error).message}` };
  }
  await logActivity(admin, "Deneme e-postası gönderdi", c.subject_tr, to);
  return { ok: true };
}

export async function sendCampaignAction(fd: FormData) {
  const admin = await requireAdmin("admin");
  const id = Number(fd.get("id"));
  const c = await getCampaign(id);
  if (!c || c.status !== "draft") redirect(`/admin/campaigns/${id}`);
  if (!smtpConfigured()) redirect(`/admin/campaigns/${id}?done=nosmtp`);
  const count = await startCampaign(id);
  if (count === null) redirect(`/admin/campaigns/${id}`);
  await logActivity(admin, "E-posta gönderimini başlattı", c.subject_tr, `${AUDIENCE_INFO[c.audience].label} · ${count} alıcı`);
  // Runs after the answer is sent; the hourly jobs pick up whatever is left if the server restarts.
  after(() => processCampaign(id, 55 * 60_000));
  revalidatePath("/admin/campaigns");
  redirect(`/admin/campaigns/${id}`);
}

export async function cancelCampaignAction(fd: FormData) {
  const admin = await requireAdmin("admin");
  const id = Number(fd.get("id"));
  const c = await getCampaign(id);
  await cancelCampaign(id);
  if (c) await logActivity(admin, "E-posta gönderimini durdurdu", c.subject_tr);
  redirect(`/admin/campaigns/${id}`);
}

export async function deleteCampaignAction(fd: FormData) {
  const admin = await requireAdmin("admin");
  const id = Number(fd.get("id"));
  const c = await getCampaign(id);
  await deleteDraft(id);
  if (c) await logActivity(admin, "E-posta taslağını sildi", c.subject_tr);
  revalidatePath("/admin/campaigns");
  redirect("/admin/campaigns");
}

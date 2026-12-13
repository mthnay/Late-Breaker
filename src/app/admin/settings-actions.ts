"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import { LIVE_TAG } from "@/lib/live";
import { sendTestEmail } from "@/lib/mailer";
import { commitImage, discardImage, takeImage } from "@/lib/admin-form";
import { SETTINGS_TAG, getSettingsFresh, isImageSettingKey, saveSettings, setImageSetting } from "@/lib/settings";
import { SETTING_KEYS, validateSettings, type SettingKey, type Settings } from "@/lib/settings-schema";

export type SettingsFormState = {
  values?: Settings;
  errors?: Partial<Record<SettingKey | "form", string>>;
  saved?: boolean;
};

export async function saveSettingsAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await requireAdmin("admin");
  const values = Object.fromEntries(
    SETTING_KEYS.map((k) => [k, String(formData.get(k) ?? "").trim()]),
  ) as Settings;
  values.whatsapp = values.whatsapp.replace(/[^0-9]/g, "");

  const errors = validateSettings(values);
  if (Object.keys(errors).length) return { values, errors };

  try {
    await saveSettings(values);
  } catch (err) {
    console.error("[admin] save settings failed", err);
    return { values, errors: { form: "Kaydedilemedi. Lütfen tekrar deneyin." } };
  }
  updateTag(SETTINGS_TAG);
  await logFromSession("Site ayarlarını kaydetti");
  return { values, saved: true };
}

export type TestEmailState = { message?: string; ok?: boolean };

export async function sendTestEmailAction(): Promise<TestEmailState> {
  await requireAdmin("admin");
  const { notify_email } = await getSettingsFresh();
  if (!notify_email) return { message: "Önce bildirim e-postasını kaydedin." };
  const error = await sendTestEmail(notify_email);
  return error ? { message: error } : { ok: true, message: `Test e-postası ${notify_email} adresine gönderildi.` };
}

export type ImageSettingState = { error?: string; saved?: boolean; imageId?: string | null };

/** Saves one photo setting; the form names it in the "slot" field and sends the file under that name. */
export async function saveImageSettingAction(_prev: ImageSettingState, formData: FormData): Promise<ImageSettingState> {
  await requireAdmin("admin");
  const slot = formData.get("slot");
  if (!isImageSettingKey(slot)) return { error: "Geçersiz görsel alanı." };
  const previous = (await getSettingsFresh())[slot] || null;
  const image = await takeImage(formData, slot, previous);
  if ("error" in image) return { error: image.error, imageId: previous };
  try {
    await setImageSetting(slot, image.id);
  } catch (err) {
    await discardImage(previous, image.id);
    console.error("[admin] save image setting failed", err);
    return { error: "Kaydedilemedi. Lütfen tekrar deneyin.", imageId: previous };
  }
  await commitImage(previous, image.id);
  updateTag(SETTINGS_TAG);
  return { saved: true, imageId: image.id };
}

export type RefreshLiveState = { message?: string };

/** Drops the cached F1 / MotoGP data and headlines; the next visit fetches them again. */
export async function refreshLiveAction(): Promise<RefreshLiveState> {
  await requireAdmin("admin");
  updateTag(LIVE_TAG);
  await logFromSession("Canlı veri önbelleğini temizledi");
  return { message: "Önbellek temizlendi. Veriler bir sonraki ziyarette yeniden alınacak." };
}

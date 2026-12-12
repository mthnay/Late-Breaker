"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { LIVE_TAG } from "@/lib/live";
import { sendTestEmail } from "@/lib/mailer";
import { commitImage, discardImage, takeImage } from "@/lib/admin-form";
import { SETTINGS_TAG, getSettingsFresh, saveSettings, setHeroImage } from "@/lib/settings";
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

export type HeroImageState = { error?: string; saved?: boolean; imageId?: string | null };

export async function saveHeroImageAction(_prev: HeroImageState, formData: FormData): Promise<HeroImageState> {
  await requireAdmin("admin");
  const previous = (await getSettingsFresh()).hero_image || null;
  const image = await takeImage(formData, "hero", previous);
  if ("error" in image) return { error: image.error, imageId: previous };
  try {
    await setHeroImage(image.id);
  } catch (err) {
    await discardImage(previous, image.id);
    console.error("[admin] save hero image failed", err);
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
  return { message: "Önbellek temizlendi. Veriler bir sonraki ziyarette yeniden alınacak." };
}

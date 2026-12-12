"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sendTestEmail } from "@/lib/mailer";
import { SETTINGS_TAG, getSettingsFresh, saveSettings } from "@/lib/settings";
import { SETTING_KEYS, validateSettings, type SettingKey, type Settings } from "@/lib/settings-schema";

export type SettingsFormState = {
  values?: Settings;
  errors?: Partial<Record<SettingKey | "form", string>>;
  saved?: boolean;
};

export async function saveSettingsAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await requireAdmin();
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
  await requireAdmin();
  const { notify_email } = await getSettingsFresh();
  if (!notify_email) return { message: "Önce bildirim e-postasını kaydedin." };
  const error = await sendTestEmail(notify_email);
  return error ? { message: error } : { ok: true, message: `Test e-postası ${notify_email} adresine gönderildi.` };
}

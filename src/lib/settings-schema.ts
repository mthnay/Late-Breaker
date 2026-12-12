/** Site settings editable from /admin/settings. Shared by the server and the admin form. */

export type SettingType = "email" | "tel" | "text" | "url" | "textarea";

export const SETTING_GROUPS = [
  {
    title: "İletişim",
    fields: [
      { key: "contact_email", label: "E-posta (sitede görünür)", type: "email" },
      { key: "phone", label: "Telefon", type: "tel", placeholder: "+90 5xx xxx xx xx" },
      { key: "whatsapp", label: "WhatsApp numarası", type: "tel", placeholder: "905xxxxxxxxx", help: "Ülke koduyla, boşluksuz. Boş bırakılırsa WhatsApp düğmesi görünmez." },
      { key: "address", label: "Adres", type: "textarea" },
      { key: "hours_tr", label: "Çalışma saatleri (TR)", type: "text", placeholder: "Hafta içi 09:00 – 18:00" },
      { key: "hours_en", label: "Çalışma saatleri (EN)", type: "text", placeholder: "Weekdays 09:00 – 18:00 (GMT+3)" },
    ],
  },
  {
    title: "Sosyal medya",
    fields: [
      { key: "instagram", label: "Instagram", type: "url", placeholder: "https://instagram.com/..." },
      { key: "youtube", label: "YouTube", type: "url", placeholder: "https://youtube.com/@..." },
      { key: "tiktok", label: "TikTok", type: "url", placeholder: "https://tiktok.com/@..." },
      { key: "x", label: "X (Twitter)", type: "url", placeholder: "https://x.com/..." },
      { key: "linkedin", label: "LinkedIn", type: "url", placeholder: "https://linkedin.com/company/..." },
    ],
  },
  {
    title: "Şirket ve bildirimler",
    fields: [
      { key: "legal_name", label: "Yasal şirket unvanı", type: "text", help: "KVKK aydınlatma metninde veri sorumlusu olarak görünür." },
      { key: "notify_email", label: "Yeni talep bildirimi gidecek e-posta", type: "email", help: "Boşsa bildirim gönderilmez. SMTP ayarları sunucu ortam değişkenlerinden gelir." },
    ],
  },
  {
    title: "Canlı veriler (F1 · MotoGP sayfası)",
    fields: [
      {
        key: "feeds_tr",
        label: "Haber akışları (TR)",
        type: "textarea",
        placeholder: "https://tr.motorsport.com/rss/f1/news/",
        help: "Her satıra bir RSS adresi. Boş bırakılırsa motorsport.com Türkiye F1 ve MotoGP akışları kullanılır. Sitede yalnızca başlık, tarih ve kaynağa bağlantı gösterilir.",
      },
      {
        key: "feeds_en",
        label: "Haber akışları (EN)",
        type: "textarea",
        placeholder: "https://www.autosport.com/rss/f1/news/",
        help: "Boş bırakılırsa Autosport, Crash.net ve The Race akışları kullanılır.",
      },
    ],
  },
] as const satisfies readonly {
  title: string;
  fields: readonly { key: string; label: string; type: SettingType; placeholder?: string; help?: string }[];
}[];

export type SettingKey = (typeof SETTING_GROUPS)[number]["fields"][number]["key"];
export type Settings = Record<SettingKey, string>;

export const SETTING_FIELDS = SETTING_GROUPS.flatMap((g) => g.fields as readonly { key: SettingKey; type: SettingType }[]);
export const SETTING_KEYS = SETTING_FIELDS.map((f) => f.key);

export const SOCIAL_KEYS = ["instagram", "youtube", "tiktok", "x", "linkedin"] as const satisfies readonly SettingKey[];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Returns an error message per invalid key. */
export function validateSettings(values: Settings): Partial<Record<SettingKey, string>> {
  const errors: Partial<Record<SettingKey, string>> = {};
  for (const { key, type } of SETTING_FIELDS) {
    const v = values[key];
    const max = key.startsWith("feeds_") ? 2000 : 500;
    if (v.length > max) errors[key] = `En fazla ${max} karakter.`;
    else if (!v) continue;
    else if (type === "email" && !EMAIL_RE.test(v)) errors[key] = "Geçerli bir e-posta girin.";
    else if (type === "url" && !/^https:\/\/[^\s]+\.[^\s]+$/.test(v)) errors[key] = "https:// ile başlayan bir adres girin.";
    else if (key.startsWith("feeds_") && v.split(/\r?\n/).some((l) => l.trim() && !/^https?:\/\/[^\s]+\.[^\s]+$/.test(l.trim())))
      errors[key] = "Her satıra http(s):// ile başlayan bir adres yazın.";
    else if (key.startsWith("feeds_") && v.split(/\r?\n/).filter((l) => l.trim()).length > 10) errors[key] = "En fazla 10 kaynak ekleyin.";
    else if (type === "tel" && !/^\+?[0-9 ()-]{7,20}$/.test(v)) errors[key] = "Geçerli bir numara girin.";
  }
  return errors;
}

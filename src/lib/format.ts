const dateTime = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: process.env.TZ_DISPLAY ?? "Europe/Istanbul",
});

export const formatDate = (d: Date | string) => dateTime.format(new Date(d));

export const STATUS_LABELS = { new: "Yeni", read: "Okundu", archived: "Arşiv" } as const;

export const STATUS_STYLES = {
  new: "bg-brand-50 text-brand-700 ring-brand-100",
  read: "bg-slate-100 text-slate-700 ring-slate-200",
  archived: "bg-amber-50 text-amber-800 ring-amber-100",
} as const;

const TOPIC_LABELS: Record<string, string> = { sponsorship: "Sponsorluk", press: "Basın", other: "Diğer" };

export const topicLabel = (slug: string, programTitle?: string | null) => programTitle ?? TOPIC_LABELS[slug] ?? slug;

export const serviceLabel = (r: { service_title: string | null; service_slug: string }) =>
  topicLabel(r.service_slug, r.service_title);

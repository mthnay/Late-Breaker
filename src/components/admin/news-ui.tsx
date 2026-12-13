import type { PostStatus } from "@/lib/editorial";

export const STATUS_LABELS: Record<PostStatus | "scheduled", string> = {
  draft: "Taslak",
  review: "Onay bekliyor",
  scheduled: "Zamanlanmış",
  published: "Yayında",
};

const STYLES: Record<PostStatus | "scheduled", string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  review: "bg-amber-50 text-amber-800 ring-amber-200",
  scheduled: "bg-sky-50 text-sky-800 ring-sky-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

/** A published post with a future date is shown as scheduled. */
export const displayStatus = (status: PostStatus, publishedAt: Date | string) =>
  status === "published" && new Date(publishedAt).getTime() > Date.now() ? "scheduled" : status;

export function StatusBadge({ status, publishedAt }: { status: PostStatus; publishedAt: Date | string }) {
  const s = displayStatus(status, publishedAt);
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ${STYLES[s]}`}>{STATUS_LABELS[s]}</span>;
}

/** "3 sa önce", "2 gün önce" … */
export function ago(d: Date | string) {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "az önce";
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} gün önce`;
  return new Date(d).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", year: "numeric" });
}

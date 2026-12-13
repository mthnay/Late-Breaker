import type { Metadata } from "next";
import ContentList, { ContentHeader } from "@/components/admin/ContentList";
import { AD_PLACEMENT_OPTIONS, label } from "@/lib/admin-options";
import { ads, adTotals, runsOn, todayIstanbul } from "@/lib/ads";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Reklamlar" };

const fmt = new Intl.NumberFormat("tr-TR");
const rate = (clicks: number, views: number) => (views > 0 ? `%${((clicks / views) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}` : "–");
const day = (d: string) => d.split("-").reverse().join(".");

export default async function AdminAdsPage() {
  await requireAdmin("admin");
  const [rows, totals] = await Promise.all([ads.list(), adTotals()]);
  const today = todayIstanbul();
  return (
    <>
      <ContentHeader
        title="Reklamlar"
        newHref="/admin/ads/new"
        newLabel="Yeni reklam"
        intro="Sitede dört sabit reklam yeri var ve her birinde aynı anda yalnızca bir banner görünür (aynı yere birden çok reklam koyarsanız ağırlığa göre dönüşümlü gösterilir). Reklamlar 'Reklam' etiketiyle gösterilir. Reklam ağı ya da çerez kullanılmaz; yalnızca günlük görüntülenme ve tıklama sayıları tutulur."
      />
      <ul className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
        {AD_PLACEMENT_OPTIONS.map(([key, text]) => {
          const live = rows.filter((r) => r.placement === key && r.is_active && r.image_id && runsOn(r, today)).length;
          return (
            <li key={key} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
              <span>{text}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${live ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                {live ? `${live} yayında` : "boş"}
              </span>
            </li>
          );
        })}
      </ul>
      <ContentList
        entity="ads"
        basePath="/admin/ads"
        empty="Henüz reklam yok."
        thumbClass="h-10 w-40"
        items={rows.map((r) => {
          const t = totals.get(r.id) ?? { views: 0, clicks: 0, views30: 0, clicks30: 0 };
          const status = r.starts_on && r.starts_on > today ? "Planlandı" : r.ends_on && r.ends_on < today ? "Süresi doldu" : null;
          return {
            id: r.id,
            title: r.name,
            imageId: r.image_id,
            active: r.is_active,
            badges: status ? [status] : [],
            meta: (
              <>
                {label(AD_PLACEMENT_OPTIONS, r.placement)}
                {(r.starts_on || r.ends_on) && ` · ${r.starts_on ? day(r.starts_on) : "…"} – ${r.ends_on ? day(r.ends_on) : "…"}`}
                <br />
                Son 30 gün: {fmt.format(t.views30)} görüntülenme, {fmt.format(t.clicks30)} tıklama ({rate(t.clicks30, t.views30)}) · Toplam: {fmt.format(t.views)} /{" "}
                {fmt.format(t.clicks)}
              </>
            ),
          };
        })}
      />
    </>
  );
}

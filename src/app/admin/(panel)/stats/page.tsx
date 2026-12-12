import type { Metadata } from "next";
import Link from "next/link";
import DailyChart from "@/components/admin/DailyChart";
import { requireAdmin } from "@/lib/auth";
import { getStatsReport } from "@/lib/stats";

export const metadata: Metadata = { title: "İstatistikler" };

const RANGES = [7, 30, 90] as const;
const num = new Intl.NumberFormat("tr-TR");
const DEVICE: Record<string, string> = { mobile: "Telefon", tablet: "Tablet", desktop: "Bilgisayar" };
const SOURCE: Record<string, string> = { direct: "Doğrudan / bilinmiyor", google: "Google", bing: "Bing", yandex: "Yandex", duckduckgo: "DuckDuckGo", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", linkedin: "LinkedIn", tiktok: "TikTok", x: "X (Twitter)" };

export default async function AdminStatsPage({ searchParams }: PageProps<"/admin/stats">) {
  await requireAdmin();
  const requested = Number((await searchParams).days);
  const days = (RANGES as readonly number[]).includes(requested) ? requested : 30;
  const r = await getStatsReport(days);
  const change = r.previousViews ? Math.round(((r.views - r.previousViews) / r.previousViews) * 100) : null;
  const totalDevices = r.devices.reduce((s, d) => s + d.views, 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">İstatistikler</h1>
        <nav className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-slate-200" aria-label="Dönem">
          {RANGES.map((d) => (
            <Link
              key={d}
              href={`/admin/stats?days=${d}`}
              aria-current={d === days ? "page" : undefined}
              className="rounded-full px-4 py-1.5 text-sm hover:bg-slate-100 aria-[current=page]:bg-slate-900 aria-[current=page]:text-white"
            >
              {d} gün
            </Link>
          ))}
        </nav>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Çerezsiz sayaç: yalnızca günlük toplamlar tutulur (sayfa, geldiği site, cihaz türü). IP adresi, kimlik ya da tarayıcıda saklanan bir bilgi yoktur;
        bu yüzden &quot;ziyaret&quot; sayısı yaklaşıktır. &quot;Takip etme&quot; tercihi açık olan ziyaretçiler ve arama motoru botları sayılmaz.
      </p>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <Tile label="Sayfa görüntüleme" value={num.format(r.views)} note={change === null ? "önceki dönem verisi yok" : `${change >= 0 ? "▲" : "▼"} %${Math.abs(change)} önceki ${days} güne göre`} />
        <Tile label="Ziyaret (yaklaşık)" value={num.format(r.visits)} note="başka siteden ya da doğrudan gelişler" />
        <Tile label="Ziyaret başına sayfa" value={r.visits ? (r.views / r.visits).toFixed(1).replace(".", ",") : "—"} note="ortalama" />
      </dl>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="mb-4 font-semibold">Günlük görüntüleme</h2>
        {r.views ? <DailyChart data={r.daily} /> : <p className="py-10 text-center text-slate-500">Bu dönemde henüz veri yok.</p>}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Ranked title="En çok görüntülenen sayfalar" rows={r.pages.map((p) => ({ key: p.path, label: p.path, value: p.views, href: p.path.endsWith("/*") ? undefined : p.path }))} />
        <Ranked title="Nereden geldiler" rows={r.sources.map((s) => ({ key: s.source, label: SOURCE[s.source] ?? s.source, value: s.visits }))} />
        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="mb-4 font-semibold">Cihaz</h2>
          {totalDevices ? (
            <ul className="space-y-3 text-sm">
              {r.devices.map((d) => (
                <li key={d.device} className="flex items-center gap-3">
                  <span className="w-24">{DEVICE[d.device] ?? d.device}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(d.views / totalDevices) * 100}%` }} />
                  </span>
                  <span className="w-12 text-right tabular-nums">%{Math.round((d.views / totalDevices) * 100)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">Veri yok.</p>
          )}
        </section>
        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="mb-4 font-semibold">Dil</h2>
          {r.languages.length ? (
            <ul className="space-y-2 text-sm">
              {r.languages.map((l) => (
                <li key={l.lang} className="flex justify-between">
                  <span>{l.lang === "tr" ? "Türkçe" : l.lang === "en" ? "İngilizce" : l.lang}</span>
                  <span className="tabular-nums">{num.format(l.views)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">Veri yok.</p>
          )}
        </section>
      </div>
    </>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  );
}

function Ranked({ title, rows }: { title: string; rows: { key: string; label: string; value: number; href?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-slate-500">Veri yok.</p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="group">
                <td className="relative py-1.5 pr-3">
                  <span className="absolute inset-y-1 left-0 rounded bg-brand-600/10" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden />
                  <span className="relative block truncate px-2">
                    {r.href ? (
                      <a href={r.href} target="_blank" className="hover:underline">
                        {r.label}
                      </a>
                    ) : (
                      r.label
                    )}
                  </span>
                </td>
                <td className="w-16 py-1.5 text-right tabular-nums">{num.format(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

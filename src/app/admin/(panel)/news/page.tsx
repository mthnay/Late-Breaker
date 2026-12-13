import type { Metadata } from "next";
import Link from "next/link";
import { deletePostAction, duplicatePostAction } from "@/app/admin/news-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { StatusBadge, ago } from "@/components/admin/news-ui";
import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { listNews, newsCounts, type NewsFilter } from "@/lib/editorial";
import { formatDate } from "@/lib/format";
import { isPostCategory } from "@/lib/posts";

export const metadata: Metadata = { title: "Haberler" };

const category = Object.fromEntries(POST_CATEGORY_OPTIONS);
const TABS: [NewsFilter, string][] = [
  ["all", "Tümü"],
  ["review", "Onay bekleyen"],
  ["draft", "Taslaklar"],
  ["scheduled", "Zamanlanmış"],
  ["published", "Yayında"],
];
const FILTERS = TABS.map(([f]) => f);

export default async function AdminNewsPage({ searchParams }: PageProps<"/admin/news">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const filter = (FILTERS as string[]).includes(one("filter")) ? (one("filter") as NewsFilter) : "all";
  const q = one("q").trim().slice(0, 100);
  const cat = isPostCategory(one("category")) ? one("category") : "";
  const mine = one("mine") === "1";
  const [rows, counts] = await Promise.all([listNews({ filter, q, category: cat, author: mine ? me.username : undefined }), newsCounts()]);

  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(filter !== "all" && { filter }), ...(q && { q }), ...(cat && { category: cat }), ...(mine && { mine: "1" }), ...over });
    for (const [k, v] of [...p]) if (!v || (k === "filter" && v === "all")) p.delete(k);
    const s = p.toString();
    return s ? `/admin/news?${s}` : "/admin/news";
  };
  const filtered = !!(q || cat || mine);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Haberler</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/news/templates" className="btn-ghost">
            Şablonlar
          </Link>
          <Link href="/admin/news/new" className="btn-primary">
            + Yeni haber
          </Link>
        </div>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        {me.role === "admin"
          ? "Editörlerin onaya gönderdiği haberler en üstte görünür. Yayın tarihi ileride olan haberler o saatte kendiliğinden yayına girer."
          : "Haberlerinizi taslak olarak yazın, hazır olunca onaya gönderin; bir yönetici onaylayınca yayına girer."}
      </p>

      <nav aria-label="Durum" className="mt-6 flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map(([f, text]) => (
          <Link
            key={f}
            href={href({ filter: f })}
            aria-current={filter === f ? "page" : undefined}
            className="-mb-px flex items-center gap-2 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-900 aria-[current=page]:border-brand-600 aria-[current=page]:text-slate-900"
          >
            {text}
            <span
              className={`rounded-full px-1.5 text-xs tabular-nums ${f === "review" && counts.review ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-500"}`}
            >
              {counts[f]}
            </span>
          </Link>
        ))}
      </nav>

      <form className="mt-4 flex flex-wrap items-center gap-2" role="search">
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <input name="q" defaultValue={q} placeholder="Başlık veya kısa adla ara" aria-label="Ara" className="field mt-0 w-64 max-w-full" />
        <select name="category" defaultValue={cat} aria-label="Kategori" className="field mt-0 w-auto">
          <option value="">Tüm kategoriler</option>
          {POST_CATEGORY_OPTIONS.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 px-2 text-sm">
          <input type="checkbox" name="mine" value="1" defaultChecked={mine} className="size-4 accent-brand-600" />
          Yalnızca benimkiler
        </label>
        <button type="submit" className="btn-ghost">
          Filtrele
        </button>
        {filtered && (
          <Link href={href({ q: "", category: "", mine: "" })} className="text-sm text-slate-500 hover:text-slate-900">
            Temizle
          </Link>
        )}
      </form>

      <ul className="mt-4 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && (
          <li className="p-10 text-center text-slate-500">
            {filtered || filter !== "all" ? "Bu filtreye uyan haber yok." : "Henüz haber yok. İlk haberi bir şablonla başlatabilirsiniz."}
          </li>
        )}
        {rows.map((p) => {
          const locked = me.role !== "admin" && p.status === "published";
          return (
            <li key={p.id} className={`flex flex-wrap items-center gap-4 p-4 ${p.status === "review" ? "bg-amber-50/40" : ""}`}>
              <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                {p.image_id && <img src={`/media/${p.image_id}`} alt="" className="size-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/news/${p.id}`} className="font-medium hover:text-brand-700">
                  {p.title_tr || "(başlıksız)"}
                </Link>
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-slate-500">
                  <span>{category[p.category]}</span>
                  <span>{formatDate(p.published_at)}</span>
                  <span title={p.created_by ? `Oluşturan: ${p.created_by}` : undefined}>
                    {[p.updated_by || p.created_by, ago(p.updated_at)].filter(Boolean).join(" · ")}
                  </span>
                  {p.status === "published" && <span title="Son 30 gün, TR + EN">{p.views30.toLocaleString("tr-TR")} görüntülenme</span>}
                  {p.notes > 0 && <span>💬 {p.notes}</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {p.is_featured && (
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100">Manşet</span>
                )}
                {!p.title_en && <span className="rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-500 ring-1 ring-slate-200">EN yok</span>}
                <StatusBadge status={p.status} publishedAt={p.published_at} />
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/news/${p.id}`} className="btn-ghost px-3 py-1.5">
                  {locked ? "Gör" : p.status === "review" && me.role === "admin" ? "İncele" : "Düzenle"}
                </Link>
                <form action={duplicatePostAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="btn-ghost px-3 py-1.5" title="Taslak kopyasını oluştur">
                    Kopyala
                  </button>
                </form>
                {!locked && (
                  <form action={deletePostAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <ConfirmButton
                      message={`"${p.title_tr}" silinsin mi? Notları ve eski sürümleri de silinir; geri alınamaz.`}
                      className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50"
                    >
                      Sil
                    </ConfirmButton>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

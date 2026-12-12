import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDate, serviceLabel, STATUS_LABELS, STATUS_STYLES } from "@/lib/format";
import { countByStatus, isRequestStatus, listRequests, PAGE_SIZE } from "@/lib/requests";

export const metadata: Metadata = { title: "Talepler" };

const TABS = [
  { key: "new", label: "Yeni" },
  { key: "read", label: "Okundu" },
  { key: "archived", label: "Arşiv" },
  { key: "all", label: "Tümü" },
] as const;

export default async function RequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  await requireAdmin("admin");
  const sp = await searchParams;
  const status = isRequestStatus(sp.status) || sp.status === "all" ? sp.status : "new";
  const page = Math.max(1, Number(sp.page) || 1);

  const [{ rows, total }, counts] = await Promise.all([listRequests(status, page), countByStatus()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">İletişim talepleri</h1>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Durum">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/requests?status=${t.key}`}
            aria-current={status === t.key ? "page" : undefined}
            className="rounded-full bg-white px-3.5 py-1.5 text-sm ring-1 ring-slate-200 aria-[current=page]:bg-ink aria-[current=page]:text-white aria-[current=page]:ring-ink"
          >
            {t.label} <span className="opacity-60">{counts[t.key]}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 ? (
          <p className="p-10 text-center text-slate-500">Bu görünümde talep yok.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tarih</th>
                <th className="px-4 py-3 font-medium">Kişi</th>
                <th className="px-4 py-3 font-medium">Konu</th>
                <th className="px-4 py-3 font-medium">Telefon</th>
                <th className="px-4 py-3 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDate(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/requests/${r.id}`} className="font-medium text-brand-700 hover:underline">
                      {r.name}
                    </Link>
                    <div className="text-slate-500">{r.company ?? r.email}</div>
                  </td>
                  <td className="px-4 py-3">{serviceLabel(r)}</td>
                  <td className="px-4 py-3 text-slate-600">{r.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${STATUS_STYLES[r.status]}`}>
                      {STATUS_LABELS[r.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <nav className="mt-6 flex items-center gap-3 text-sm" aria-label="Sayfalar">
          {page > 1 && (
            <Link href={`/admin/requests?status=${status}&page=${page - 1}`} className="btn-ghost bg-white">
              ← Önceki
            </Link>
          )}
          <span className="text-slate-500">
            Sayfa {page} / {pages}
          </span>
          {page < pages && (
            <Link href={`/admin/requests?status=${status}&page=${page + 1}`} className="btn-ghost bg-white">
              Sonraki →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

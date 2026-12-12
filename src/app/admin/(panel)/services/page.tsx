import type { Metadata } from "next";
import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { iconPath } from "@/lib/icons";
import { listServices } from "@/lib/services";
import { deleteServiceAction, toggleServiceAction } from "../../actions";

export const metadata: Metadata = { title: "Programlar" };

export default async function AdminServicesPage() {
  await requireAdmin();
  const services = await listServices();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Programlar</h1>
        <Link href="/admin/services/new" className="btn-primary">
          + Yeni program
        </Link>
      </div>
      <p className="mt-2 text-sm text-slate-500">Değişiklikler kaydedildiği anda sitede görünür.</p>

      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {services.length === 0 && <li className="p-10 text-center text-slate-500">Henüz program yok.</li>}
        {services.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-4 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={iconPath(s.icon)} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <Link href={`/admin/services/${s.id}`} className="font-medium hover:text-brand-700">
                {s.title_tr}
              </Link>
              <div className="text-sm text-slate-500">
                {s.title_en} · <span className="font-mono">{s.slug}</span> · sıra {s.sort_order}
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${s.is_active ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : "bg-slate-100 text-slate-600 ring-slate-200"}`}
            >
              {s.is_active ? "Yayında" : "Gizli"}
            </span>
            <div className="flex gap-2">
              <form action={toggleServiceAction}>
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="active" value={String(!s.is_active)} />
                <button type="submit" className="btn-ghost px-3 py-1.5">
                  {s.is_active ? "Gizle" : "Yayınla"}
                </button>
              </form>
              <Link href={`/admin/services/${s.id}`} className="btn-ghost px-3 py-1.5">
                Düzenle
              </Link>
              <form action={deleteServiceAction}>
                <input type="hidden" name="id" value={s.id} />
                <ConfirmButton
                  message={`"${s.title_tr}" silinsin mi? Bu işlem geri alınamaz.`}
                  className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50"
                >
                  Sil
                </ConfirmButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

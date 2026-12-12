import type { Metadata } from "next";
import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { mediaUrl } from "@/lib/media";
import { listProjects } from "@/lib/projects";
import { deleteProjectAction, toggleProjectAction } from "../../project-actions";

export const metadata: Metadata = { title: "Projeler" };

export default async function AdminProjectsPage() {
  await requireAdmin();
  const projects = await listProjects();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Projeler</h1>
        <Link href="/admin/projects/new" className="btn-primary">
          + Yeni proje
        </Link>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        Referans çalışmalarınız. &quot;Öne çıkar&quot; işaretli olanlar ana sayfada da görünür.
      </p>

      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {projects.length === 0 && <li className="p-10 text-center text-slate-500">Henüz proje yok.</li>}
        {projects.map((p) => {
          const img = mediaUrl(p.image_id);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                {img && <img src={img} alt="" className="size-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/projects/${p.id}`} className="font-medium hover:text-brand-700">
                  {p.title_tr}
                </Link>
                <div className="text-sm text-slate-500">
                  {[p.client, p.year, p.slug].filter(Boolean).join(" · ")} · sıra {p.sort_order}
                </div>
              </div>
              <div className="flex gap-1.5">
                {p.is_featured && (
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
                    Öne çıkan
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${p.is_active ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : "bg-slate-100 text-slate-600 ring-slate-200"}`}
                >
                  {p.is_active ? "Yayında" : "Gizli"}
                </span>
              </div>
              <div className="flex gap-2">
                <form action={toggleProjectAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="active" value={String(!p.is_active)} />
                  <button type="submit" className="btn-ghost px-3 py-1.5">
                    {p.is_active ? "Gizle" : "Yayınla"}
                  </button>
                </form>
                <Link href={`/admin/projects/${p.id}`} className="btn-ghost px-3 py-1.5">
                  Düzenle
                </Link>
                <form action={deleteProjectAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <ConfirmButton
                    message={`"${p.title_tr}" silinsin mi? Görseliyle birlikte kalıcı olarak silinir.`}
                    className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50"
                  >
                    Sil
                  </ConfirmButton>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

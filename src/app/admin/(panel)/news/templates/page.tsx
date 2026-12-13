import type { Metadata } from "next";
import Link from "next/link";
import { deleteTemplateAction } from "@/app/admin/news-actions";
import { BackLink } from "@/components/admin/ContentList";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { ago } from "@/components/admin/news-ui";
import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { requireAdmin } from "@/lib/auth";
import { templates } from "@/lib/editorial";
import { findPlaceholders } from "@/lib/post-format";

export const metadata: Metadata = { title: "Haber şablonları" };

const category = Object.fromEntries(POST_CATEGORY_OPTIONS);

export default async function TemplatesPage() {
  await requireAdmin();
  const rows = await templates.list();
  return (
    <>
      <BackLink href="/admin/news">Haberler</BackLink>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Haber şablonları</h1>
        <Link href="/admin/news/templates/new" className="btn-primary">
          + Yeni şablon
        </Link>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Sık yazılan haberler için hazır iskeletler. Yeni haber açarken seçilir; bir haberi de “Şablon olarak kaydet” ile buraya ekleyebilirsiniz.
      </p>
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && <li className="p-10 text-center text-slate-500">Henüz şablon yok.</li>}
        {rows.map((t) => {
          const holes = findPlaceholders(`${t.title_tr}\n${t.excerpt_tr}\n${t.body_tr}`).length;
          return (
            <li key={t.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/news/templates/${t.id}`} className="font-medium hover:text-brand-700">
                  {t.name}
                </Link>
                <p className="text-sm text-slate-500">{t.description}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {category[t.category]} · {holes} doldurulacak alan · {t.title_en || t.body_en ? "TR + EN" : "yalnızca TR"}
                  {t.updated_by && ` · ${t.updated_by}, ${ago(t.updated_at)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/news/new?template=${t.id}`} className="btn-ghost px-3 py-1.5">
                  Bununla yaz
                </Link>
                <Link href={`/admin/news/templates/${t.id}`} className="btn-ghost px-3 py-1.5">
                  Düzenle
                </Link>
                <form action={deleteTemplateAction}>
                  <input type="hidden" name="id" value={t.id} />
                  <ConfirmButton message={`"${t.name}" şablonu silinsin mi?`} className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50">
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

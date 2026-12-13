import type { Metadata } from "next";
import Link from "next/link";
import { deleteContentAction } from "@/app/admin/content-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { adminRiderList } from "@/lib/riders";

export const metadata: Metadata = { title: "Sporcular" };

export default async function AdminRidersPage() {
  await requireAdmin();
  const { items, apiOk } = await adminRiderList();
  return (
    <>
      <ContentHeader
        title="Sporcular"
        newHref="/admin/riders/new"
        newLabel="Sporcu ekle"
        intro="MotoGP ve Moto2 sporcuları otomatik gelir; onlara fotoğraf ve biyografi ekleyebilir ya da gizleyebilirsiniz. Diğer serilerden sporcuları (ör. WorldSBK, Türkiye şampiyonası) elle ekleyin."
      />
      {!apiOk && (
        <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          MotoGP sporcu listesi şu an alınamadı. Elle eklenen sporcular aşağıda; MotoGP sporcuları servis yanıt verince görünür.
        </p>
      )}
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {items.length === 0 && <li className="p-10 text-center text-slate-500">Henüz sporcu yok.</li>}
        {items.map((r) => {
          const href = r.source === "motogp" ? `/admin/riders/motogp/${r.motogpId}` : `/admin/riders/${r.rowId}`;
          return (
            <li key={r.key} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <Link href={href} className="font-medium hover:text-brand-700">
                  {r.name}
                </Link>
                <div className="text-sm text-slate-500">{[r.nationality, r.series, r.team].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs font-medium">
                <span className={`rounded-full px-2.5 py-1 ring-1 ${r.source === "motogp" ? "bg-sky-50 text-sky-700 ring-sky-100" : "bg-violet-50 text-violet-700 ring-violet-100"}`}>
                  {r.source === "motogp" ? "MotoGP verisi" : "Elle eklendi"}
                </span>
                {r.hasPhoto && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Fotoğraf</span>}
                {r.hasBio && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Biyografi</span>}
                <span className={`rounded-full px-2.5 py-1 ring-1 ${r.active ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : "bg-slate-100 text-slate-600 ring-slate-200"}`}>
                  {r.active ? "Yayında" : "Gizli"}
                </span>
              </div>
              <div className="flex gap-2">
                <Link href={href} className="btn-ghost px-3 py-1.5">
                  Düzenle
                </Link>
                {r.rowId !== null && (
                  <form action={deleteContentAction}>
                    <input type="hidden" name="entity" value="riders" />
                    <input type="hidden" name="id" value={r.rowId} />
                    <ConfirmButton
                      message={
                        r.source === "motogp"
                          ? `"${r.name}" için eklenen fotoğraf ve biyografi silinsin mi? Sporcu MotoGP verisiyle görünmeye devam eder.`
                          : `"${r.name}" silinsin mi? Bu işlem geri alınamaz.`
                      }
                      className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50"
                    >
                      {r.source === "motogp" ? "Sıfırla" : "Sil"}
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

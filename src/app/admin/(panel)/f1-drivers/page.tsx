import type { Metadata } from "next";
import Link from "next/link";
import { deleteContentAction } from "@/app/admin/content-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { ContentHeader } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { f1Notes } from "@/lib/f1-notes";
import { cachedF1Grid, type F1Grid } from "@/lib/live/f1-drivers";

export const metadata: Metadata = { title: "F1 pilotları" };

export default async function AdminF1DriversPage() {
  await requireAdmin();
  const [grid, notes] = await Promise.all([cachedF1Grid().catch((): F1Grid | null => null), f1Notes.list()]);
  const byId = new Map(notes.map((n) => [n.driver_id, n]));
  // Notes for drivers no longer on the grid stay editable too.
  const rows = [
    ...(grid?.drivers ?? []).map((d) => ({ id: d.id, name: d.name, team: d.teamName, note: byId.get(d.id) })),
    ...notes.filter((n) => !grid?.drivers.some((d) => d.id === n.driver_id)).map((n) => ({ id: n.driver_id, name: n.driver_id, team: "", note: n })),
  ];
  return (
    <>
      <ContentHeader
        title="F1 pilotları"
        intro="Sezonun pilotları ve istatistikleri açık F1 veri servisinden otomatik gelir. Her pilota fotoğraf, biyografi, önemli haber, basın toplantısı, video ve F1 öncesi serilerini ekleyebilirsiniz."
      />
      {!grid && (
        <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">F1 pilot listesi şu an alınamadı. Biraz sonra tekrar deneyin.</p>
      )}
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && <li className="p-10 text-center text-slate-500">Henüz pilot yok.</li>}
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <Link href={`/admin/f1-drivers/${r.id}`} className="font-medium hover:text-brand-700">
                {r.name}
              </Link>
              <div className="text-sm text-slate-500">{r.team}</div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs font-medium">
              {r.note?.photo_id && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Fotoğraf</span>}
              {(r.note?.bio_tr || r.note?.bio_en) && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Biyografi</span>}
              {r.note?.press_url && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Basın</span>}
              {r.note?.video_url && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Video</span>}
            </div>
            <div className="flex gap-2">
              <Link href={`/admin/f1-drivers/${r.id}`} className="btn-ghost px-3 py-1.5">
                Düzenle
              </Link>
              {r.note && (
                <form action={deleteContentAction}>
                  <input type="hidden" name="entity" value="f1notes" />
                  <input type="hidden" name="id" value={r.note.id} />
                  <ConfirmButton
                    message={`"${r.name}" için eklenen bilgiler silinsin mi? Pilot F1 verisiyle görünmeye devam eder.`}
                    className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50"
                  >
                    Sıfırla
                  </ConfirmButton>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { deleteContentAction } from "@/app/admin/content-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { ContentHeader } from "@/components/admin/ContentList";
import { CIRCUIT_SHAPES } from "@/content/circuits";
import { requireAdmin } from "@/lib/auth";
import { f1CircuitNotes, parseHotspots } from "@/lib/f1-notes";

export const metadata: Metadata = { title: "F1 pistleri" };

export default async function AdminF1CircuitsPage() {
  await requireAdmin();
  const notes = await f1CircuitNotes.list();
  const byId = new Map(notes.map((n) => [n.circuit_id, n]));
  const rows = Object.entries(CIRCUIT_SHAPES)
    .map(([id, s]) => ({ id, name: s.name, place: s.place, note: byId.get(id) }))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  return (
    <>
      <ContentHeader
        title="F1 pistleri"
        intro="Pistlerin geçmişi (1950'den beri kazananlar) ve haritası otomatik gelir. Her piste bir tanıtım yazısı ve haritada numarayla gösterilen kritik noktalar (zor virajlar, sollama ve kaza noktaları) ekleyebilirsiniz."
      />
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <Link href={`/admin/f1-circuits/${r.id}`} className="font-medium hover:text-brand-700">
                {r.name}
              </Link>
              <div className="text-sm text-slate-500">{r.place}</div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs font-medium">
              {(r.note?.intro_tr || r.note?.intro_en) && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">Tanıtım</span>}
              {r.note && parseHotspots(r.note.hotspots).length > 0 && (
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-brand-100">{parseHotspots(r.note.hotspots).length} kritik nokta</span>
              )}
            </div>
            <div className="flex gap-2">
              <Link href={`/admin/f1-circuits/${r.id}`} className="btn-ghost px-3 py-1.5">
                Düzenle
              </Link>
              {r.note && (
                <form action={deleteContentAction}>
                  <input type="hidden" name="entity" value="f1circuits" />
                  <input type="hidden" name="id" value={r.note.id} />
                  <ConfirmButton message={`"${r.name}" için eklenen yazılar silinsin mi?`} className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50">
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

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/ContentList";
import F1CircuitForm from "@/components/admin/F1CircuitForm";
import { TrackMap } from "@/components/f1-circuit";
import { CIRCUIT_SHAPES } from "@/content/circuits";
import { requireAdmin } from "@/lib/auth";
import { getCircuitNoteFresh, parseHotspots } from "@/lib/f1-notes";

export const metadata: Metadata = { title: "F1 pistini düzenle" };

export default async function EditF1CircuitPage({ params }: PageProps<"/admin/f1-circuits/[circuitId]">) {
  await requireAdmin();
  const { circuitId } = await params;
  const shape = CIRCUIT_SHAPES[circuitId];
  if (!shape) notFound();
  const row = await getCircuitNoteFresh(circuitId);
  const spots = parseHotspots(row?.hotspots ?? "").map((s, i) => ({ n: i + 1, name: s.name, at: s.at }));
  return (
    <>
      <BackLink href="/admin/f1-circuits">F1 pistleri</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">{shape.name}</h1>
      <div className="mb-6 rounded-2xl bg-slate-900 p-6 text-white">
        <TrackMap shape={shape} spots={spots} ticks animated={false} className="mx-auto max-h-96 w-full" title={shape.name} />
        <p className="mt-3 text-sm text-slate-300">Mavi noktalar turdaki konumu (%) gösterir; kritik noktanın satırına bu sayıyı yazın. Sarı numaralar kayıtlı noktalardır.</p>
      </div>
      <F1CircuitForm initial={{ circuit_id: circuitId, intro_tr: row?.intro_tr ?? "", intro_en: row?.intro_en ?? "", hotspots: row?.hotspots ?? "" }} />
    </>
  );
}

"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { Locale } from "@/i18n/config";

/* Winners at one circuit with era buttons (all / before 2000 / 2000 and later). */

export type HistoryRow = { season: number; round: number; name: string; driverId: string; driver: string; team: string; color: string; grid: number };
type Era = "all" | "pre" | "post";

export function CircuitHistory({
  rows,
  lang,
  labels,
}: {
  rows: HistoryRow[];
  lang: Locale;
  labels: { all: string; pre: string; post: string; year: string; race: string; winner: string; team: string; grid: string; empty: string };
}) {
  const [era, setEra] = useState<Era>("all");
  const shown = [...rows].reverse().filter((r) => era === "all" || (era === "pre" ? r.season < 2000 : r.season >= 2000));
  const count = (e: Era) => rows.filter((r) => e === "all" || (e === "pre" ? r.season < 2000 : r.season >= 2000)).length;
  const th = "px-3 py-2 text-left text-[11px] font-bold tracking-[0.16em] whitespace-nowrap text-white/45 uppercase";
  return (
    <div>
      <div role="group" aria-label={labels.year} className="mb-5 flex flex-wrap gap-2">
        {(["all", "pre", "post"] as const).map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={era === e}
            onClick={() => setEra(e)}
            className="border border-white/10 px-4 py-2 text-xs font-bold tracking-[0.16em] text-white/60 uppercase transition hover:border-white/30 hover:text-white aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
          >
            {labels[e]} <span className="ml-1 opacity-60">{count(e)}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="border border-dashed border-white/15 p-8 text-center text-white/55">{labels.empty}</p>
      ) : (
        <div className="max-h-[32rem] overflow-auto ring-1 ring-white/[0.07]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-carbon-900">
              <tr>
                <th className={th}>{labels.year}</th>
                <th className={th}>{labels.winner}</th>
                <th className={th}>{labels.team}</th>
                <th className={`${th} text-right`}>{labels.grid}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {shown.map((r) => (
                <tr key={`${r.season}-${r.round}`} style={{ "--team": r.color } as CSSProperties}>
                  <td className="px-3 py-2.5 tabular-nums text-white/60">{r.season}</td>
                  <td className="px-3 py-2.5">
                    <Link href={`/${lang}/f1/drivers/${r.driverId}`} className="font-semibold hover:underline">
                      {r.driver}
                    </Link>
                    {r.name && <span className="ml-2 hidden text-xs text-white/35 sm:inline">{r.name}</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2 text-white/70">
                      <span className="size-2 -skew-x-12 bg-(--team)" aria-hidden />
                      {r.team}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-white/60">{r.grid > 0 ? r.grid : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

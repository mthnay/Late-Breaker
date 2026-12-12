"use client";

import { useState } from "react";

type Day = { day: string; views: number; visits: number };

const dayFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" });
const num = new Intl.NumberFormat("tr-TR");

/** Daily page views as thin bars (one series, so no legend), with a hover tooltip and a table for screen readers. */
export default function DailyChart({ data }: { data: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.views));
  // A round-ish top value for the single recessive gridline.
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / step) * step;
  const H = 180;
  const n = data.length;
  const cur = hover !== null ? data[hover] : null;
  const label = (d: string) => dayFmt.format(new Date(`${d}T00:00:00Z`));

  return (
    <figure className="relative">
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${n * 10} ${H}`} preserveAspectRatio="none" className="h-48 w-full" aria-hidden>
          <line x1="0" x2={n * 10} y1={H - (H * max) / top} y2={H - (H * max) / top} stroke="#e2e8f0" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2={n * 10} y1={H - 0.5} y2={H - 0.5} stroke="#cbd5e1" vectorEffect="non-scaling-stroke" />
          {data.map((d, i) => {
            const h = d.views ? Math.max(2, (H * d.views) / top) : 0;
            return (
              <g key={d.day}>
                <rect x={i * 10 + 1} y={H - h} width={8} height={h} rx={1.5} fill={hover === i ? "#b80500" : "#e10600"} opacity={hover === null || hover === i ? 1 : 0.55} />
                {/* Hit area wider and taller than the bar. */}
                <rect x={i * 10} y={0} width={10} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
        {cur && hover !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-slate-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg"
            style={{ left: `${((hover + 0.5) / n) * 100}%` }}
          >
            <p className="font-semibold">{label(cur.day)}</p>
            <p>
              {num.format(cur.views)} görüntüleme · {num.format(cur.visits)} ziyaret
            </p>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-500">
        <span>{label(data[0].day)}</span>
        <span>en yüksek: {num.format(max)}</span>
        <span>{label(data[n - 1].day)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-slate-500 hover:text-slate-900">Tablo olarak göster</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-xs text-slate-500">
              <th className="py-1">Gün</th>
              <th className="py-1 text-right">Görüntüleme</th>
              <th className="py-1 text-right">Ziyaret</th>
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.day} className="border-t border-slate-100">
                <td className="py-1">{label(d.day)}</td>
                <td className="py-1 text-right tabular-nums">{num.format(d.views)}</td>
                <td className="py-1 text-right tabular-nums">{num.format(d.visits)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

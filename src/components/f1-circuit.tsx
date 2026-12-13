import type { CircuitShape } from "@/content/circuits";
import { pointAlong } from "@/lib/track-path";

/* The animated track outline used on the circuit pages (and, with position ticks, in the panel). */

export type MapSpot = { n: number; name: string; at: number };

export function TrackMap({
  shape,
  spots = [],
  ticks = false,
  animated = true,
  className = "",
  title,
}: {
  shape: CircuitShape;
  spots?: MapSpot[];
  ticks?: boolean;
  animated?: boolean;
  className?: string;
  title: string;
}) {
  const unit = Math.max(shape.width, shape.height) / 1000;
  return (
    <svg viewBox={`0 0 ${shape.width} ${shape.height}`} className={className} role="img" aria-label={title}>
      <path d={shape.path} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={30 * unit} strokeLinejoin="round" />
      <path
        d={shape.path}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={7 * unit}
        strokeLinejoin="round"
        strokeLinecap="round"
        className={animated ? "track-line" : undefined}
      />
      {animated && (
        <g className="track-car">
          <circle r={11 * unit} fill="var(--color-brand-500, #e10600)" stroke="#fff" strokeWidth={3 * unit}>
            <animateMotion dur="16s" begin="2.4s" repeatCount="indefinite" path={shape.path} />
          </circle>
        </g>
      )}
      {ticks &&
        Array.from({ length: 10 }, (_, i) => {
          const p = pointAlong(shape.path, i / 10);
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={7 * unit} fill="#0ea5e9" />
              <text x={p.x + 12 * unit} y={p.y - 12 * unit} fontSize={26 * unit} fontWeight={700} fill="#0369a1">
                {i * 10}%
              </text>
            </g>
          );
        })}
      {spots.map((s) => {
        const p = pointAlong(shape.path, s.at / 100);
        return (
          <g key={s.n}>
            <title>{s.name}</title>
            <circle className="track-spot-ring" cx={p.x} cy={p.y} r={16 * unit} fill="none" stroke="#fbbf24" strokeWidth={3 * unit} />
            <circle cx={p.x} cy={p.y} r={16 * unit} fill="#fbbf24" />
            <text x={p.x} y={p.y} dy="0.35em" textAnchor="middle" fontSize={18 * unit} fontWeight={800} fill="#111">
              {s.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

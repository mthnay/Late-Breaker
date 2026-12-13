/** Geometry for the generated track outlines (paths made only of M/L commands, closed with Z). */

export type Pt = { x: number; y: number };

export function pathPoints(d: string): Pt[] {
  return [...d.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
}

/** The point a fraction (0–1) of the way round the closed path, measured along the track. */
export function pointAlong(d: string, fraction: number): Pt {
  const pts = pathPoints(d);
  if (pts.length === 0) return { x: 0, y: 0 };
  const loop = [...pts, pts[0]];
  const seg = loop.slice(1).map((p, i) => Math.hypot(p.x - loop[i].x, p.y - loop[i].y));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = (((fraction % 1) + 1) % 1) * total;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const t = seg[i] ? Math.min(1, left / seg[i]) : 0;
      return { x: loop[i].x + (loop[i + 1].x - loop[i].x) * t, y: loop[i].y + (loop[i + 1].y - loop[i].y) * t };
    }
    left -= seg[i];
  }
  return pts[0];
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Adds "is-visible" to every [data-reveal] element as it scrolls into view.
 * Mounted once in the layout; also picks up elements added by client navigation.
 */
export function RevealObserver() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}

/* ---------- Clock shared by all countdowns (one timer per page) ---------- */

let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const getNow = () => now || Date.now();
const getServerNow = () => null;

export type CountdownLabels = { days: string; hours: string; minutes: string; seconds: string; live: string };

/** Live countdown to an ISO date. Renders placeholders on the server, ticks in the browser. */
export function Countdown({ to, labels, compact = false }: { to: string; labels: CountdownLabels; compact?: boolean }) {
  const current = useSyncExternalStore(subscribe, getNow, getServerNow);
  const left = current === null ? null : Math.max(0, new Date(to).getTime() - current);

  if (left === 0) {
    return (
      <p className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-wider text-brand-500 uppercase italic">
        <span className="size-2.5 animate-pulse-dot rounded-full bg-brand-500" />
        {labels.live}
      </p>
    );
  }

  const parts =
    left === null
      ? ["--", "--", "--", "--"]
      : [left / 86_400_000, (left / 3_600_000) % 24, (left / 60_000) % 60, (left / 1000) % 60].map((n) =>
          String(Math.floor(n)).padStart(2, "0"),
        );
  const names = [labels.days, labels.hours, labels.minutes, labels.seconds];

  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-live="off">
      {parts.map((p, i) => (
        <div
          key={names[i]}
          className={`grid place-items-center bg-white/[0.06] ring-1 ring-white/10 ${compact ? "min-w-14 px-2 py-2" : "min-w-[4.5rem] px-3 py-3 sm:min-w-20"}`}
        >
          <span className={`display tabular-nums ${compact ? "text-3xl" : "text-4xl sm:text-5xl"}`} suppressHydrationWarning>
            {p}
          </span>
          <span className="mt-1 text-[10px] font-semibold tracking-[0.2em] text-white/50 uppercase">{names[i]}</span>
        </div>
      ))}
    </div>
  );
}

/** Counts up to `value` the first time it scrolls into view. */
export function CountUp({ value, duration = 1600 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        setShown(Math.round(value * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      setShown(0);
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {shown}
    </span>
  );
}

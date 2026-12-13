"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Arrow, LiveDot } from "./icons";

/**
 * Scroll-linked scenes (Apple-style): writes the scroll progress of every [data-scroll]
 * element into its --p custom property (0 → 1), and the page's into --page-p on [data-page-progress] elements.
 * CSS turns --p into motion (wheels turning, tyre marks, vehicles driving through).
 *   data-scroll="view"  (default) 0 when the top enters at the bottom, 1 when the bottom leaves at the top
 *   data-scroll="pin"   for tall sections with a sticky stage: 0 at the top, 1 when the end reaches the bottom
 *   data-scroll="leave" 0 while the top is at the top of the viewport, 1 once it has scrolled out
 *   data-scroll="enter" 0 when the top enters at the bottom, 1 once the whole element is in view
 * Does nothing when the visitor prefers reduced motion: the CSS then shows still layouts.
 */
export function ScrollScenes() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const tracked = new WeakSet<Element>();
    const visible = new Set<HTMLElement>();
    let frame = 0;

    const progress = (el: HTMLElement, vh: number) => {
      const r = el.getBoundingClientRect();
      const mode = el.dataset.scroll;
      const p =
        mode === "pin"
          ? -r.top / Math.max(1, r.height - vh)
          : mode === "leave"
            ? -r.top / Math.max(1, r.height)
            : mode === "enter"
              ? (vh - r.top) / Math.max(1, Math.min(r.height, vh))
              : (vh - r.top) / (vh + r.height);
      return Math.min(1, Math.max(0, p));
    };

    // Last value written per element: unchanged values are not written again (each write restyles the element's subtree).
    const written = new WeakMap<Element, string>();
    const write = (el: HTMLElement, name: string, value: string) => {
      if (written.get(el) === name + value) return;
      written.set(el, name + value);
      el.style.setProperty(name, value);
    };
    const update = () => {
      frame = 0;
      const vh = innerHeight;
      const max = root.scrollHeight - vh;
      // Read every position first, then write: mixing the two makes the browser lay out the page once per element.
      const next: [HTMLElement, string][] = [];
      for (const el of visible) {
        if (!el.isConnected) visible.delete(el);
        else next.push([el, progress(el, vh).toFixed(3)]);
      }
      // The page progress goes only to the few elements that show it, not to <html> (that would restyle the whole page).
      const page = (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(3);
      document.querySelectorAll<HTMLElement>("[data-page-progress]").forEach((el) => write(el, "--page-p", page));
      for (const [el, p] of next) write(el, "--p", p);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) visible.add(el);
          else {
            // Leave it at its end state so it does not stop half-way when scrolled past quickly.
            write(el, "--p", progress(el, innerHeight).toFixed(3));
            visible.delete(el);
          }
        }
        schedule();
      },
      { rootMargin: "25% 0px" },
    );
    const scan = () =>
      document.querySelectorAll<HTMLElement>("[data-scroll]").forEach((el) => {
        if (tracked.has(el)) return;
        tracked.add(el);
        write(el, "--p", progress(el, innerHeight).toFixed(3));
        io.observe(el);
      });
    scan();
    update();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => {
      io.disconnect();
      mo.disconnect();
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}

/**
 * Pointer effects for mouse / trackpad users: cards light up where the pointer is
 * (--mx / --my on .card-race, used by the spotlight gradient in globals.css).
 */
export function PointerEffects() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let last: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(".card-race");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
      card.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    addEventListener("pointermove", onMove, { passive: true });
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}

/**
 * Start lights on the first visit of the session (home page only; see INTRO in the layout
 * script). The sequence itself is CSS; this lets the hero animations start as the lights go
 * out, removes the overlay afterwards, and skips it on click or key press.
 */
export function StartLights() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("intro")) return;
    try {
      sessionStorage.setItem("lb-intro", "1");
    } catch {
      /* ignore */
    }
    const go = () => root.classList.add("intro-go");
    const end = () => root.classList.remove("intro", "intro-go");
    const t1 = setTimeout(go, 1500);
    const t2 = setTimeout(end, 2300);
    const skip = () => {
      clearTimeout(t1);
      clearTimeout(t2);
      go();
      setTimeout(end, 450);
    };
    addEventListener("keydown", skip, { once: true });
    addEventListener("pointerdown", skip, { once: true });
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      removeEventListener("keydown", skip);
      removeEventListener("pointerdown", skip);
    };
  }, []);
  return (
    <div className="start-lights" aria-hidden>
      <div className="flex gap-3 sm:gap-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="start-lights-pod" style={{ "--i": i } as React.CSSProperties}>
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  );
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

/** The shared one-second clock: null on the server and during hydration, then Date.now(). */
export const useNow = () => useSyncExternalStore(subscribe, getNow, getServerNow);

export type CountdownLabels = { days: string; hours: string; minutes: string; seconds: string; live: string };

/** Live countdown to an ISO date. Renders placeholders on the server, ticks in the browser. */
export function Countdown({ to, labels, compact = false }: { to: string; labels: CountdownLabels; compact?: boolean }) {
  const current = useSyncExternalStore(subscribe, getNow, getServerNow);
  const left = current === null ? null : Math.max(0, new Date(to).getTime() - current);

  if (left === 0) {
    return (
      <p className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-wider text-brand-500 uppercase italic">
        <LiveDot />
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

/**
 * Round "back to top" button that appears once the visitor is more than a screen down.
 * Its ring fills with the page's scroll progress (--page-p from ScrollScenes).
 */
export function BackToTop({ label }: { label: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onScroll = () => setShown(scrollY > innerHeight * 1.2);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
      onClick={() => {
        scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        // Keyboard users land at the top of the page too.
        document.querySelector<HTMLElement>("header a")?.focus({ preventScroll: true });
      }}
      className={`group fixed right-4 bottom-4 z-40 grid size-12 place-items-center rounded-full bg-carbon-900/95 text-white shadow-xl ring-1 ring-white/10 transition duration-300 hover:bg-brand-600 hover:text-snow sm:right-6 sm:bottom-6 ${
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="2" />
        <circle data-page-progress className="back-to-top-ring text-brand-500 group-hover:text-snow" cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeWidth="2" pathLength={1} />
      </svg>
      <Arrow dir="up" className="size-5" />
    </button>
  );
}

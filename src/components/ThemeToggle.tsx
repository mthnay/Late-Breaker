"use client";

import type { MouseEvent } from "react";

type Theme = "light" | "dark";

const systemTheme = (): Theme => (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");

/** Saves the choice; picking the system's own theme goes back to following the system. */
function apply(theme: Theme) {
  const root = document.documentElement;
  try {
    if (theme === systemTheme()) localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  if (theme === systemTheme()) delete root.dataset.theme;
  else root.dataset.theme = theme;
}

/**
 * Light / dark switch. The icon shown follows CSS (light:/dark: variants), so the server
 * render never needs to know the theme. The new theme grows from the button as a circle
 * where the View Transitions API is available and motion is welcome.
 */
export default function ThemeToggle({ labels, className = "" }: { labels: { light: string; dark: string }; className?: string }) {
  function toggle(e: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const current = (root.dataset.theme as Theme | undefined) ?? systemTheme();
    const next: Theme = current === "dark" ? "light" : "dark";

    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply(next);
      return;
    }
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => apply(next)).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`group relative grid size-10 place-items-center text-white/70 transition hover:text-white ${className}`}
    >
      {/* Dark theme: offer light (sun) */}
      <span className="light:hidden">
        <span className="sr-only">{labels.light}</span>
        <svg viewBox="0 0 24 24" className="size-5 transition duration-500 group-hover:rotate-90" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      </span>
      {/* Light theme: offer dark (moon) */}
      <span className="dark:hidden">
        <span className="sr-only">{labels.dark}</span>
        <svg viewBox="0 0 24 24" className="size-5 transition duration-500 group-hover:-rotate-12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      </span>
    </button>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import type { Video } from "@/lib/video";

/* Client pieces of the F1 extras: the winking-eye link, the gossip disclaimer gate and a click-to-load vertical player. */

/** A small eye that winks now and then; it is the (only) way into the gossip corner. */
export function WinkLink({
  href,
  label,
  className = "",
}: {
  href: string;
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={`wink-link group inline-flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 48 32" className="h-6 w-9" aria-hidden>
        <path
          d="M3 16C9 6 17 2 24 2s15 4 21 14c-6 10-14 14-21 14S9 26 3 16Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <g className="wink-eye">
          <circle cx="24" cy="16" r="7" fill="currentColor" />
          <circle cx="26.5" cy="13.5" r="2.2" fill="var(--color-ink, #000)" />
        </g>
        <path
          className="wink-lid"
          d="M3 16C9 6 17 2 24 2s15 4 21 14"
          fill="var(--color-ink, #000)"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </Link>
  );
}

const GATE_KEY = "lb-gossip-ok";
const gateSubscribe = (cb: () => void) => {
  window.addEventListener("lb-gossip-ok", cb);
  return () => window.removeEventListener("lb-gossip-ok", cb);
};
const gateRead = () => {
  try {
    return sessionStorage.getItem(GATE_KEY) === "1";
  } catch {
    return false;
  }
};

/** Shows the disclaimer until the visitor accepts it (remembered for this browser session). */
export function GossipGate({
  labels,
  backHref,
  children,
}: {
  labels: { gateTitle: string; gateText: string; accept: string; back: string };
  backHref: string;
  children: ReactNode;
}) {
  const ok = useSyncExternalStore(gateSubscribe, gateRead, () => false);
  if (ok) return <>{children}</>;
  return (
    <div
      role="alertdialog"
      aria-labelledby="gossip-gate-title"
      aria-describedby="gossip-gate-text"
      className="mx-auto max-w-2xl border border-amber-400/40 bg-amber-400/[0.06] p-6 sm:p-10"
    >
      <p className="text-5xl" aria-hidden>
        😉
      </p>
      <h2 id="gossip-gate-title" className="display mt-4 text-4xl">
        {labels.gateTitle}
      </h2>
      <p id="gossip-gate-text" className="mt-4 leading-7 text-white/75">
        {labels.gateText}
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <button
          type="button"
          className="btn-race"
          onClick={() => {
            try {
              sessionStorage.setItem(GATE_KEY, "1");
            } catch {}
            window.dispatchEvent(new Event("lb-gossip-ok"));
          }}
        >
          {labels.accept}
        </button>
        <Link
          href={backHref}
          className="self-center text-white/60 underline underline-offset-4 hover:text-white"
        >
          {labels.back}
        </Link>
      </div>
    </div>
  );
}

const SITE: Record<Video["provider"], string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  instagram: "Instagram",
};

/** A video that loads its platform's player only when clicked (no third-party requests before that). */
export function ClickToPlay({
  video,
  url,
  title,
  labels,
}: {
  video: Video;
  url: string;
  title: string;
  labels: { load: string; loadNote: string; open: string };
}) {
  const [on, setOn] = useState(false);
  const [thumbOk, setThumbOk] = useState(true);
  const site = SITE[video.provider];
  const fill = (s: string) => s.replaceAll("{site}", site);
  const aspect = video.vertical ? "aspect-[9/16]" : "aspect-video";
  if (on) {
    return (
      <div
        className={`relative ${aspect} overflow-hidden bg-black ring-1 ring-white/10`}
      >
        <iframe
          src={video.embed}
          title={title}
          className="absolute inset-0 size-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }
  return (
    <div
      className={`group relative ${aspect} overflow-hidden bg-carbon-800 ring-1 ring-white/10`}
    >
      {video.thumb && thumbOk ? (
        // eslint-disable-next-line @next/next/no-img-element -- third-party thumbnail, loaded lazily
        <img
          src={video.thumb}
          alt=""
          loading="lazy"
          onError={() => setThumbOk(false)}
          className="absolute inset-0 size-full object-cover opacity-80 transition group-hover:opacity-100"
        />
      ) : (
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#f58529,transparent_45%),radial-gradient(circle_at_80%_90%,#8134af,transparent_50%),#1a1a22] opacity-70"
          aria-hidden
        />
      )}
      <button
        type="button"
        onClick={() => setOn(true)}
        className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
        aria-label={`${labels.load}: ${title}`}
      >
        <span className="grid size-16 place-items-center rounded-full bg-brand-600 shadow-lg transition group-hover:scale-110">
          <svg viewBox="0 0 24 24" className="ml-1 size-7" aria-hidden>
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        </span>
        <span className="max-w-[85%] text-center text-xs text-white/80 drop-shadow">
          {fill(labels.loadNote)}
        </span>
      </button>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute right-2 bottom-2 bg-black/60 px-2 py-1 text-[11px] text-white/80 hover:text-white"
      >
        {fill(labels.open)}
      </a>
    </div>
  );
}

/** The paper-seller kid at the foot of every page: a click spills his papers, then opens the weekly paper. */
export function PaperPeek({ href, label, hint, children }: { href: string; label: string; hint: string; children: ReactNode }) {
  const router = useRouter();
  const [spill, setSpill] = useState(false);
  return (
    <Link
      href={href}
      aria-label={label}
      data-paper-peek
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        e.preventDefault();
        setSpill(true);
        window.setTimeout(() => router.push(href), 750);
      }}
      className={`paper-peek group relative block w-20 sm:w-28 ${spill ? "is-spilling" : ""}`}
    >
      <span className="paper-peek-hint pointer-events-none absolute -top-7 right-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-black opacity-0 shadow transition group-hover:opacity-100 group-focus-visible:opacity-100">
        {hint}
      </span>
      {children}
      {spill &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="paper-sheet-fly absolute top-1/3 left-1/3 block h-7 w-9 border border-black/30 bg-[#f4efe1]" style={{ "--i": i } as React.CSSProperties} aria-hidden />
        ))}
    </Link>
  );
}

/**
 * Small animated icons for the public site. They are plain SVG (server-renderable); the motion
 * lives in globals.css ("Animated icons") and plays when the nearest link, button or .group is
 * hovered or focused, or once when the icon appears. Nothing moves for visitors who prefer
 * reduced motion. All icons are decorative (aria-hidden): the text next to them carries the meaning.
 */

type IconProps = { className?: string };

const svg = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const ARROWS = {
  right: "M4 12h15M13 6l6 6-6 6",
  left: "M20 12H5M11 6l-6 6 6 6",
  up: "M12 20V5M6 11l6-6 6 6",
  down: "M12 4v15M6 13l6 6 6-6",
  external: "M7 17 17 7M9 7h8v8",
};

/** Arrow that shoots out in its direction and comes back on hover (replaces the "→" and "↗" characters). */
export function Arrow({ dir = "right", className = "size-[1em]", strokeWidth = 2.4 }: IconProps & { dir?: keyof typeof ARROWS; strokeWidth?: number }) {
  return (
    <span className={`icon-arrow icon-arrow-${dir} ${className}`} aria-hidden>
      <svg {...svg} strokeWidth={strokeWidth} className="size-full">
        <path d={ARROWS[dir]} />
      </svg>
    </span>
  );
}

/** Chequered flag that waves once when it appears and again on hover. */
export function FlagIcon({ className = "size-[1.15em]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={`icon-flag ${className}`} aria-hidden>
      <path d="M4.5 2.5v19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <g className="icon-flag-cloth">
        <path d="M5.5 3.5h14v10h-14z" fill="currentColor" opacity="0.25" />
        <path d="M5.5 3.5h3.5v3.33H5.5zM12.5 3.5H16v3.33h-3.5zM9 6.83h3.5v3.34H9zM16 6.83h3.5v3.34H16zM5.5 10.17H9v3.33H5.5zM12.5 10.17H16v3.33h-3.5z" fill="currentColor" />
      </g>
    </svg>
  );
}

/** Check mark that draws itself when it appears (copied, sent, saved). */
export function CheckIcon({ className = "size-[1em]" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2.6" className={`icon-check ${className}`}>
      <path d="m4.5 12.5 5 5 10-11" pathLength={1} />
    </svg>
  );
}

/** Two sheets; the back one slides out on hover. */
export function CopyIcon({ className = "size-[1em]" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2" className={`icon-copy ${className}`}>
      <rect x="8" y="8" width="12" height="12" rx="1.5" />
      <path className="icon-copy-back" d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
    </svg>
  );
}

/** Cross that turns a quarter on hover. */
export function CloseIcon({ className = "size-5" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2.2" className={`icon-close ${className}`}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/** Clock whose hands sweep round on hover. */
export function ClockIcon({ className = "size-4" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2" className={`icon-clock ${className}`}>
      <circle cx="12" cy="12" r="9" />
      <path className="icon-clock-hour" d="M12 12V8" />
      <path className="icon-clock-minute" d="M12 12l3.5 2" />
    </svg>
  );
}

/** Calendar page; the top sheet flips on hover. */
export function CalendarIcon({ className = "size-4" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2" className={`icon-calendar ${className}`}>
      <rect x="3" y="5" width="18" height="16" rx="1" />
      <path className="icon-calendar-top" d="M3 10h18" />
      <path d="M8 3v4M16 3v4" />
      <path className="icon-calendar-dot" d="M8 15h.01M12 15h.01M16 15h.01" strokeWidth="3" />
    </svg>
  );
}

/** Download arrow that drops into the tray on hover. */
export function DownloadIcon({ className = "size-4" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2" className={`icon-download ${className}`}>
      <path className="icon-download-arrow" d="M12 4v11M7 10l5 5 5-5" />
      <path d="M4 17v3h16v-3" />
    </svg>
  );
}

/** Magnifier that circles once on hover, as if scanning. */
export function SearchIcon({ className = "size-5" }: IconProps) {
  return (
    <svg {...svg} strokeWidth="2" className={`icon-search ${className}`}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/** Play triangle with a slow ring pulsing out of the button (video posters). */
export function PlayIcon({ className = "ml-1 size-8" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

/** Red dot with a ring that keeps rippling out: something is live or new. */
export function LiveDot({ className = "size-2.5" }: IconProps) {
  return (
    <span className={`icon-live relative inline-block shrink-0 rounded-full bg-brand-500 ${className}`} aria-hidden>
      <span className="icon-live-ring absolute inset-0 rounded-full bg-brand-500" />
    </span>
  );
}

export function UserIcon({ className = "size-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  );
}

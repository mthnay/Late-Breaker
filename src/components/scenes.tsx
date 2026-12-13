import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { SpeedLines } from "./race";
import { Arrow } from "./icons";
import { load } from "@/lib/load";
import { mediaImage } from "@/lib/media";
import { getSettings, type ImageSettingKey } from "@/lib/settings";

/*
 * Scroll-linked scenes. ScrollScenes (motion.tsx) writes each [data-scroll] element's
 * progress into --p; the .scene-* rules in globals.css turn it into motion.
 * Without JS or with reduced motion the same markup shows a still layout.
 */

/* ---------- Drawings (original, flat vector) ---------- */

const TYRE = "#141418";
const RIM = "#a9afba";

/** Wheel that turns with --spin (set by the scene). */
function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const spokes = Array.from({ length: 5 }, (_, i) => (i * 72 * Math.PI) / 180);
  return (
    <g className="scene-wheel">
      <circle cx={cx} cy={cy} r={r} fill={TYRE} />
      <circle cx={cx} cy={cy} r={r * 0.88} fill="none" stroke="#2a2a31" strokeWidth={r * 0.05} />
      {/* Tyre marking, makes the rotation visible */}
      <path d={`M${cx - r * 0.3} ${cy - r * 0.92} A${r * 0.95} ${r * 0.95} 0 0 1 ${cx + r * 0.3} ${cy - r * 0.92}`} stroke="var(--color-brand-600)" strokeWidth={r * 0.06} fill="none" />
      <circle cx={cx} cy={cy} r={r * 0.7} fill="#1d1d23" stroke={RIM} strokeWidth={r * 0.06} />
      <circle cx={cx} cy={cy} r={r * 0.46} fill="none" stroke="#4a4a55" strokeWidth={r * 0.08} strokeDasharray={`${r * 0.06} ${r * 0.08}`} />
      {spokes.map((a) => (
        <path
          key={a}
          d={`M${cx + Math.cos(a) * r * 0.14} ${cy + Math.sin(a) * r * 0.14} L${cx + Math.cos(a + 0.12) * r * 0.66} ${cy + Math.sin(a + 0.12) * r * 0.66}`}
          stroke={RIM}
          strokeWidth={r * 0.09}
          strokeLinecap="round"
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.14} fill="var(--color-brand-600)" />
    </g>
  );
}

/** Supersport-style motorcycle, side view. */
export function Motorcycle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 250" className={className} aria-hidden>
      <ellipse cx="212" cy="246" rx="190" ry="5" fill="black" opacity=".35" />
      {/* Exhaust, swingarm, engine, forks */}
      <path d="M176 172 L70 124 L64 136 L170 186 Z" fill="#8d939e" />
      <path d="M95 186 L208 150 L214 166 L101 198 Z" fill="#2b2b33" />
      <path d="M182 120 L262 118 L272 166 L204 178 Z" fill="#26262d" />
      <path d="M326 192 L284 88 L298 82 L340 186 Z" fill="#d4a62a" />
      <Wheel cx={95} cy={190} r={56} />
      <Wheel cx={332} cy={190} r={56} />
      {/* Bodywork */}
      <path d="M36 90 L126 84 L172 102 L162 118 L58 108 Z" fill="var(--color-brand-600)" />
      <path d="M118 84 L170 100 L174 95 L128 79 Z" fill="#1c1c22" />
      <path d="M170 102 L198 90 L240 76 L266 84 L258 112 L190 118 Z" fill="var(--color-brand-700)" />
      <path d="M252 80 L294 62 L326 74 L352 100 L340 124 L302 164 L222 174 L212 140 L256 112 Z" fill="var(--color-brand-600)" />
      <path d="M264 80 L292 52 L304 55 L296 66 Z" fill="#9fb4c8" opacity=".55" />
      <path d="M332 96 L350 101 L341 110 Z" fill="#fff6d6" />
      <path d="M294 146 Q332 120 370 148 L362 152 Q332 132 302 152 Z" fill="var(--color-brand-700)" />
      <path d="M286 70 L262 64 L264 58 L290 64 Z" fill="#1c1c22" />
      {/* Livery */}
      <path d="M226 150 L330 108 L334 116 L232 160 Z" fill="#fff" opacity=".9" />
      <circle cx="282" cy="128" r="17" fill="#fff" />
      <text x="282" y="135" textAnchor="middle" fontSize="19" fontWeight="800" fontStyle="italic" fill="#111" fontFamily="var(--font-display)">
        27
      </text>
      <path d="M40 92 L120 87 L118 92 L44 97 Z" fill="#fff" opacity=".85" />
    </svg>
  );
}

/**
 * The team car: a photo with the background removed. The wheels are separate round layers
 * over the photo's own wheels, so they turn with --spin like the drawn bike's.
 * Wheel boxes are percentages of the photo (1494 × 344), centred on each hub.
 */
const CAR_WHEELS = [
  { src: "/scenes/car-wheel-rear.webp", left: "5.756%", top: "45.058%", width: "11.78%" },
  { src: "/scenes/car-wheel-front.webp", left: "71.821%", top: "44.767%", width: "12.048%" },
];

export function TeamCar({ className = "" }: { className?: string }) {
  return (
    <div className={`scene-pit-car-photo relative ${className}`}>
      <span className="scene-pit-ground absolute inset-x-[3%] -bottom-[4%] h-[12%]" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element -- small static cut-out with its own srcset */}
      <img
        src="/scenes/car-1494.webp"
        srcSet="/scenes/car-760.webp 760w, /scenes/car-1494.webp 1494w"
        sizes="(min-width: 1020px) 980px, 96vw"
        width={1494}
        height={344}
        alt=""
        loading="lazy"
        decoding="async"
        className="relative block h-auto w-full"
      />
      {CAR_WHEELS.map((w) => (
        // eslint-disable-next-line @next/next/no-img-element -- static wheel layer
        <img
          key={w.src}
          src={w.src}
          alt=""
          width={180}
          height={180}
          loading="lazy"
          decoding="async"
          className="scene-photo-wheel absolute h-auto"
          style={{ left: w.left, top: w.top, width: w.width }}
        />
      ))}
    </div>
  );
}

/** A lone wheel, for the tyre-mark divider. */
function LoneWheel({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <Wheel cx={60} cy={60} r={58} />
    </svg>
  );
}

/* ---------- Tyre-mark divider: a wheel rolls across and leaves a mark ---------- */

export function SkidDivider({ reverse = false }: { reverse?: boolean }) {
  return (
    <div data-scroll className={`scene-skid relative h-28 overflow-hidden sm:h-36 ${reverse ? "-scale-x-100" : ""}`} aria-hidden>
      <div className="scene-skid-mark absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 text-white/[0.09] sm:h-11">
        <span className="absolute inset-x-0 top-0 h-[38%]" />
        <span className="absolute inset-x-0 bottom-0 h-[38%]" />
      </div>
      <div className="scene-skid-wheel absolute top-1/2 size-20 sm:size-28">
        <LoneWheel className="size-full drop-shadow-[0_10px_18px_rgb(0_0_0/0.35)]" />
      </div>
    </div>
  );
}

/* ---------- Pit lane: the motorcycle, then the car, drive through as you scroll ---------- */

export function PitLane({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.home.pit;
  const copy = [
    { key: "moto", title: dict.disciplines.moto, text: t.motoText, cta: t.motoCta, href: `/${lang}/calendar?d=moto` },
    { key: "auto", title: dict.disciplines.auto, text: t.autoText, cta: t.autoCta, href: `/${lang}/calendar?d=auto` },
  ];
  return (
    <section data-scroll="pin" className="scene-pit relative bg-carbon-950" aria-label={t.label}>
      <div className="scene-pit-stage relative isolate overflow-hidden">
        <div className="carbon absolute inset-0 -z-10 opacity-60" aria-hidden />
        <SpeedLines count={7} />
        <p className="scene-pit-word display text-outline pointer-events-none absolute top-[8%] left-0 -z-10 text-[22vw] whitespace-nowrap select-none" aria-hidden>
          {dict.disciplines.moto} · {dict.disciplines.auto} ·
        </p>

        <div className="scene-pit-head container-page relative pt-24">
          <p className="eyebrow">{t.eyebrow}</p>
          <ol className="mt-4 flex gap-6 font-display text-sm font-bold tracking-[0.2em] uppercase italic" aria-hidden>
            {copy.map((c, i) => (
              <li key={c.key} className={`scene-pit-step-${c.key} flex items-center gap-2`}>
                <span className="text-brand-500">0{i + 1}</span> {c.title}
              </li>
            ))}
          </ol>
        </div>

        {copy.map((c) => (
          <div key={c.key} className={`scene-pit-copy scene-pit-copy-${c.key} container-page`}>
            <h2 className="display text-6xl sm:text-8xl">{c.title}</h2>
            <p className="mt-4 max-w-md text-lg text-white/65">{c.text}</p>
            <Link href={c.href} className="btn-line mt-6 px-6 py-3 text-sm">
              {c.cta} <Arrow />
            </Link>
          </div>
        ))}

        <div className="scene-pit-vehicle scene-pit-moto">
          <Suspense fallback={<Motorcycle className={MOTO_SIZE} />}>
            <VehiclePhoto slot="pit_moto_image" className={MOTO_SIZE} sizes="(min-width: 800px) 620px, 78vw">
              <Motorcycle className={MOTO_SIZE} />
            </VehiclePhoto>
          </Suspense>
        </div>
        <div className="scene-pit-vehicle scene-pit-car">
          <Suspense fallback={<TeamCar className={CAR_SIZE} />}>
            <VehiclePhoto slot="pit_car_image" className={CAR_SIZE} sizes="(min-width: 1020px) 980px, 96vw">
              <TeamCar className={CAR_SIZE} />
            </VehiclePhoto>
          </Suspense>
        </div>

        <div className="scene-pit-road absolute inset-x-0 bottom-0 -z-10 h-[16%] bg-white/[0.04]" aria-hidden>
          <span className="scene-pit-dashes absolute inset-x-0 top-1/2 h-1 -translate-y-1/2" />
          <span className="checker absolute inset-x-0 top-0 h-2 text-white/10" />
        </div>
      </div>
    </section>
  );
}

const MOTO_SIZE = "w-[min(78vw,620px)]";
const CAR_SIZE = "w-[min(96vw,980px)]";

/**
 * The photo uploaded in /admin/settings (a side view, facing right, ideally on a transparent
 * background) in place of the drawing. It sits in the same moving wrapper, so the scene's motion
 * is unchanged; without a photo, or if the settings cannot be read, the drawing stays.
 */
async function VehiclePhoto({ slot, className, sizes, children }: { slot: ImageSettingKey; className: string; sizes: string; children: ReactNode }) {
  const settings = await load("pit-photo", getSettings, null);
  const img = mediaImage(settings?.[slot] || null);
  if (!img) return children;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- responsive variants come from /media
    <img
      src={img.src}
      srcSet={img.srcSet}
      sizes={sizes}
      alt=""
      loading="lazy"
      decoding="async"
      className={`scene-pit-photo h-auto max-h-[46svh] object-contain ${className}`}
    />
  );
}

/* ---------- Tachometer: the needle climbs to the red line as the stats scroll in ---------- */

const TACHO = { cx: 200, cy: 200, r: 170, start: 135, sweep: 270, max: 14, red: 11 };
const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [+(TACHO.cx + Math.cos(a) * r).toFixed(2), +(TACHO.cy + Math.sin(a) * r).toFixed(2)];
};
const arc = (fromDeg: number, toDeg: number, r: number) => {
  const [x1, y1] = polar(fromDeg, r);
  const [x2, y2] = polar(toDeg, r);
  return `M${x1} ${y1} A${r} ${r} 0 ${toDeg - fromDeg > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};

export function Tachometer({ className = "" }: { className?: string }) {
  const { start, sweep, max, red, r } = TACHO;
  const at = (v: number) => start + (v / max) * sweep;
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <path d={arc(start, start + sweep, r)} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="2" />
      <path className="tacho-fill" d={arc(start, start + sweep, r - 14)} pathLength={1} fill="none" stroke="var(--color-brand-600)" strokeWidth="10" />
      <path d={arc(at(red), start + sweep, r - 14)} fill="none" stroke="var(--color-brand-600)" strokeOpacity=".25" strokeWidth="10" />
      {Array.from({ length: max * 2 + 1 }, (_, k) => {
        const v = k / 2;
        const major = k % 2 === 0;
        const [x1, y1] = polar(at(v), r - 26);
        const [x2, y2] = polar(at(v), r - (major ? 50 : 38));
        return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={v >= red ? "var(--color-brand-500)" : "currentColor"} strokeOpacity={major ? 0.8 : 0.4} strokeWidth={major ? 3 : 2} />;
      })}
      {Array.from({ length: max / 2 + 1 }, (_, k) => {
        const v = k * 2;
        const [x, y] = polar(at(v), r - 76);
        return (
          <text key={v} x={x} y={y + 7} textAnchor="middle" fontSize="22" fontWeight="700" fontStyle="italic" fill={v >= red ? "var(--color-brand-500)" : "currentColor"} fontFamily="var(--font-display)">
            {v}
          </text>
        );
      })}
      <text x="200" y="290" textAnchor="middle" fontSize="14" letterSpacing="4" fill="currentColor" opacity=".5" fontFamily="var(--font-display)">
        RPM ×1000
      </text>
      <g className="tacho-needle">
        <path d={`M${polar(start, -18).join(" ")} L${polar(start + 90, 5).join(" ")} L${polar(start, r - 30).join(" ")} L${polar(start - 90, 5).join(" ")} Z`} fill="var(--color-brand-600)" />
      </g>
      <circle cx="200" cy="200" r="16" fill="currentColor" />
      <circle cx="200" cy="200" r="6" fill="var(--color-brand-600)" />
    </svg>
  );
}

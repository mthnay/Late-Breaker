import type { CSSProperties } from "react";

/**
 * The team car: a photo with the background removed. The wheels are separate round layers
 * over the photo's own wheels, so they turn with --spin like the drawn bike's.
 * Wheel boxes are percentages of the photo (1494 × 344), centred on each hub.
 *
 * Livery: car-livery-*.webp holds where the red paint is (alpha) and how it is lit (grey, 50% = the
 * paint's usual brightness). When the visitor has picked a team (:root[data-team]) a layer of the team
 * colour is cut out with that mask and the lighting is laid over it (hard-light), so the car wears the
 * team's colour with its own shading; the brand mark and the silver parts stay. `paint` forces a colour
 * (the team picker's live preview).
 */
const CAR_WHEELS = [
  { src: "/scenes/car-wheel-rear.webp", left: "5.756%", top: "45.058%", width: "11.78%" },
  { src: "/scenes/car-wheel-front.webp", left: "71.821%", top: "44.767%", width: "12.048%" },
];

export function TeamCar({ className = "", paint, eager }: { className?: string; paint?: string; eager?: boolean }) {
  return (
    <div className={`scene-pit-car-photo relative isolate ${className}`} style={paint ? ({ "--car-paint": paint } as CSSProperties) : undefined}>
      <span className="scene-pit-ground absolute inset-x-[3%] -bottom-[4%] h-[12%]" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element -- small static cut-out with its own srcset */}
      <img
        src="/scenes/car-1494.webp"
        srcSet="/scenes/car-760.webp 760w, /scenes/car-1494.webp 1494w"
        sizes="(min-width: 1020px) 980px, 96vw"
        width={1494}
        height={344}
        alt=""
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="relative block h-auto w-full"
      />
      <span className="car-livery" data-always={paint ? "" : undefined} aria-hidden>
        <span className="car-livery-paint" />
        <span className="car-livery-shade" />
      </span>
      {CAR_WHEELS.map((w) => (
        // eslint-disable-next-line @next/next/no-img-element -- static wheel layer
        <img
          key={w.src}
          src={w.src}
          alt=""
          width={180}
          height={180}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="scene-photo-wheel absolute h-auto"
          style={{ left: w.left, top: w.top, width: w.width }}
        />
      ))}
    </div>
  );
}

import type { CSSProperties } from "react";

/**
 * A driver's face in a small slanted frame of the team colour (standings, podiums). Without a photo,
 * the three-letter code on the team colour. Purely visual: the name is always written next to it.
 */
export function DriverFace({
  src,
  credit,
  code,
  color,
  className = "h-9 w-9",
}: {
  src?: string;
  credit?: string;
  code: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden bg-(--face) ${className}`}
      style={{ "--face": color, clipPath: "polygon(18% 0, 100% 0, 82% 100%, 0 100%)" } as CSSProperties}
      title={credit}
      aria-hidden
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- small remote photo, sized by its frame
        <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_18%]" />
      ) : (
        <span className="font-display text-[11px] font-bold tracking-wider text-ink italic">{code}</span>
      )}
    </span>
  );
}

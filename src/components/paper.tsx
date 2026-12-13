import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { load } from "@/lib/load";
import { mediaImage } from "@/lib/media";
import { getPapers } from "@/lib/paper";
import { PaperPeek } from "./corner";

/* The newspaper corner's seller kid: the illustration uploaded in the panel, or a built-in drawing. */

function KidArt({ imageId, className = "" }: { imageId: string | null; className?: string }) {
  const img = mediaImage(imageId, 640);
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element -- local media with its own srcset
    return <img src={img.src} srcSet={img.srcSet} sizes="240px" alt="" className={`paper-kid-body w-full ${className}`} />;
  }
  return (
    <svg viewBox="0 0 200 260" className={`paper-kid-body w-full ${className}`} aria-hidden>
      {/* legs */}
      <rect x="78" y="190" width="16" height="55" rx="6" fill="#2b3a55" />
      <rect x="106" y="190" width="16" height="55" rx="6" fill="#2b3a55" />
      <ellipse cx="84" cy="248" rx="16" ry="7" fill="#111" />
      <ellipse cx="116" cy="248" rx="16" ry="7" fill="#111" />
      {/* body + paper bag */}
      <rect x="66" y="112" width="68" height="88" rx="18" fill="#e10600" />
      <path d="M66 130 L134 186" stroke="#7a4a1d" strokeWidth="7" />
      <rect x="112" y="160" width="40" height="44" rx="6" fill="#b57a3c" />
      <rect x="116" y="150" width="32" height="16" fill="#f5f0e1" />
      {/* head */}
      <circle cx="100" cy="82" r="34" fill="#f2c9a0" />
      <circle cx="88" cy="84" r="3.5" fill="#222" />
      <circle cx="112" cy="84" r="3.5" fill="#222" />
      <path d="M88 98 Q100 110 112 98" stroke="#222" strokeWidth="3" fill="#fff" />
      <circle cx="80" cy="96" r="5" fill="#f19b8a" opacity=".6" />
      <circle cx="120" cy="96" r="5" fill="#f19b8a" opacity=".6" />
      {/* cap */}
      <path d="M64 74 Q100 30 136 74 Z" fill="#1f2937" />
      <rect x="60" y="70" width="58" height="8" rx="4" fill="#111827" />
      {/* waving arm with paper */}
      <g className="paper-kid-arm">
        <rect x="40" y="70" width="14" height="56" rx="7" fill="#e10600" transform="rotate(-20 47 126)" />
        <g transform="rotate(-12 30 52)">
          <rect x="6" y="30" width="56" height="40" fill="#f5f0e1" stroke="#333" strokeWidth="1.5" />
          <rect x="12" y="36" width="44" height="7" fill="#222" />
          <rect x="12" y="48" width="20" height="16" fill="#bbb" />
          <rect x="36" y="48" width="20" height="3" fill="#999" />
          <rect x="36" y="55" width="20" height="3" fill="#999" />
          <rect x="36" y="62" width="14" height="3" fill="#999" />
        </g>
      </g>
      <rect x="132" y="120" width="14" height="50" rx="7" fill="#e10600" transform="rotate(-25 139 120)" />
    </svg>
  );
}

/** The kid on the newspaper page, swaying and shouting. */
export function PaperKid({ imageId, shout }: { imageId: string | null; shout: string }) {
  return (
    <figure className="paper-kid relative mx-auto w-48 sm:w-60" aria-hidden>
      <p className="paper-shout absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white px-4 py-1.5 text-sm font-bold whitespace-nowrap text-black shadow-lg">{shout}</p>
      <KidArt imageId={imageId} className="mt-8" />
    </figure>
  );
}

/** The kid at the foot of every page, shown only once there is an issue to read. */
export async function PaperPeekSlot({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const papers = await load("weekly paper", () => getPapers(lang), []);
  if (papers.length === 0) return null;
  const imageId = papers.find((p) => p.imageId)?.imageId ?? null;
  return (
    <PaperPeek href={`/${lang}/f1/paper`} label={dict.paperPeek.label} hint={dict.paperPeek.hint}>
      <KidArt imageId={imageId} />
    </PaperPeek>
  );
}

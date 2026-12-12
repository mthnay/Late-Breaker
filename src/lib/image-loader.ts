"use client";

/*
 * next/image loader (see next.config.ts → images.loaderFile). Uploaded images (/media/<id>) are
 * resized and converted to AVIF/WebP by our own /media route; anything else is used as it is.
 * Keep WIDTHS equal to IMAGE_WIDTHS in media-variants.ts and to deviceSizes + imageSizes.
 */
const WIDTHS = [256, 384, 640, 828, 1080, 1280, 1920];

export default function mediaLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith("/media/") || src.includes("?")) return src;
  const w = WIDTHS.find((x) => x >= width) ?? WIDTHS[WIDTHS.length - 1];
  return `${src}?w=${w}`;
}

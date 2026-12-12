import "server-only";
import { query } from "./db";
import { getMedia } from "./media";

/**
 * Smaller, modern copies of uploaded images. /media/<id>?w=640 returns the image at most 640 px
 * wide, as AVIF or WebP when the browser accepts it. Each copy is made once (with sharp) and
 * stored in media_variants, so later requests are a single database read.
 */

/** The only widths served, so nobody can make the server encode thousands of sizes. */
export const IMAGE_WIDTHS = [256, 384, 640, 828, 1080, 1280, 1920] as const;
export const isImageWidth = (w: number): w is (typeof IMAGE_WIDTHS)[number] => (IMAGE_WIDTHS as readonly number[]).includes(w);

export type VariantFormat = "avif" | "webp" | "jpeg" | "png";
const MIME: Record<VariantFormat, string> = { avif: "image/avif", webp: "image/webp", jpeg: "image/jpeg", png: "image/png" };

/** Best format the browser says it accepts; otherwise the original's own format. */
export function pickFormat(accept: string | null, originalMime: string): VariantFormat {
  const a = accept ?? "";
  if (a.includes("image/avif")) return "avif";
  if (a.includes("image/webp")) return "webp";
  return originalMime === "image/png" ? "png" : "jpeg";
}

type Sharp = typeof import("sharp").default;
let sharpModule: Promise<Sharp | null> | null = null;
/** sharp is a native module; if it is missing on the server, originals are served instead. */
function loadSharp() {
  sharpModule ??= import("sharp")
    .then((m) => m.default)
    .catch((err) => {
      console.warn("[media] sharp is not available, serving original images:", (err as Error).message);
      return null;
    });
  return sharpModule;
}

// Same copy requested by many visitors at once (a new page's first views): encode it once.
const inflight = new Map<string, Promise<Buffer | null>>();
// Encoding is CPU-heavy: at most two at a time, the rest wait.
let running = 0;
const queue: (() => void)[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= 2) await new Promise<void>((r) => queue.push(r));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    queue.shift()?.();
  }
}

async function encode(original: Buffer, width: number, format: VariantFormat): Promise<Buffer | null> {
  const sharp = await loadSharp();
  if (!sharp) return null;
  return limited(async () => {
    const img = sharp(original, { failOn: "error" }).rotate().resize({ width, withoutEnlargement: true });
    switch (format) {
      case "avif":
        return img.avif({ quality: 52, effort: 3 }).toBuffer();
      case "webp":
        return img.webp({ quality: 78 }).toBuffer();
      case "png":
        return img.png({ compressionLevel: 9, palette: true }).toBuffer();
      default:
        return img.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    }
  });
}

export type ServedImage = { mime: string; data: Buffer; variant: boolean };

/** The copy for this width and format, made now if needed. null: no such image. */
export async function getImageVariant(id: string, width: number, format: VariantFormat): Promise<ServedImage | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await query<{ data: Buffer }>(
    "SELECT data FROM media_variants WHERE media_id = $1 AND width = $2 AND format = $3",
    [id, width, format],
  );
  if (rows[0]) return { mime: MIME[format], data: rows[0].data, variant: true };

  const original = await getMedia(id);
  if (!original) return null;

  const key = `${id}:${width}:${format}`;
  let job = inflight.get(key);
  if (!job) {
    job = encode(original.data, width, format)
      .then(async (data) => {
        // Keep the copy only when it is actually smaller than the original.
        if (!data || data.length >= original.data.length) return null;
        await query(
          "INSERT INTO media_variants (media_id, width, format, data) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
          [id, width, format, data],
        );
        return data;
      })
      .catch((err) => {
        console.error("[media] could not resize", id, (err as Error).message);
        return null;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, job);
  }
  const data = await job;
  return data ? { mime: MIME[format], data, variant: true } : { mime: original.mime, data: original.data, variant: false };
}

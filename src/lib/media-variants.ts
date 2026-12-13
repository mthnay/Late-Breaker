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

export type VariantFormat = "avif" | "webp" | "jpeg" | "png" | "gif";
const MIME: Record<VariantFormat, string> = { avif: "image/avif", webp: "image/webp", jpeg: "image/jpeg", png: "image/png", gif: "image/gif" };

/** Best format the browser says it accepts; otherwise the original's own format. */
export function pickFormat(accept: string | null, originalMime: string): VariantFormat {
  const a = accept ?? "";
  if (a.includes("image/avif")) return "avif";
  if (a.includes("image/webp")) return "webp";
  if (originalMime === "image/gif") return "gif";
  return originalMime === "image/png" ? "png" : "jpeg";
}

/**
 * Whether an image has several frames (GIF, animated WebP or animated PNG), from its bytes.
 * Their copies keep every frame, as animated WebP (or GIF for browsers without WebP): AVIF and JPEG
 * would keep only the first frame.
 */
export function isAnimatedImage(buf: Buffer): boolean {
  const ascii = (from: number, to: number) => buf.toString("ascii", from, to);
  if (buf.length > 6 && ascii(0, 4) === "GIF8") {
    // More than one image descriptor after the header = more than one frame. A rough scan is enough:
    // a static GIF that looks animated only costs a WebP copy instead of an AVIF one.
    let frames = 0;
    for (let i = 13; i < buf.length - 9 && frames < 2; i++) {
      if (buf[i] === 0x21 && buf[i + 1] === 0xf9 && buf[i + 2] === 0x04) frames++;
    }
    return frames > 1;
  }
  if (buf.length > 21 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP" && ascii(12, 16) === "VP8X") return (buf[20] & 0x02) !== 0;
  if (buf.length > 8 && buf[0] === 0x89 && ascii(1, 4) === "PNG") {
    const idat = buf.indexOf("IDAT");
    const actl = buf.indexOf("acTL");
    return actl !== -1 && (idat === -1 || actl < idat);
  }
  return false;
}

/** The format an animated image's copy is made in, for a browser that asked for `format`. */
const animatedFormat = (format: VariantFormat): VariantFormat => (format === "avif" || format === "webp" ? "webp" : "gif");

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

async function encode(original: Buffer, width: number, format: VariantFormat, animated: boolean): Promise<Buffer | null> {
  const sharp = await loadSharp();
  if (!sharp) return null;
  return limited(async () => {
    if (animated) {
      // Every frame, resized; no rotate() (it would apply to the whole frame strip).
      const img = sharp(original, { failOn: "error", animated: true }).resize({ width, withoutEnlargement: true });
      return format === "webp" ? img.webp({ quality: 75, effort: 4 }).toBuffer() : img.gif().toBuffer();
    }
    const img = sharp(original, { failOn: "error" }).rotate().resize({ width, withoutEnlargement: true });
    switch (format) {
      case "avif":
        return img.avif({ quality: 52, effort: 3 }).toBuffer();
      case "webp":
        return img.webp({ quality: 78 }).toBuffer();
      case "png":
        return img.png({ compressionLevel: 9, palette: true }).toBuffer();
      case "gif":
        return img.gif().toBuffer();
      default:
        return img.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    }
  });
}

export type ServedImage = { mime: string; data: Buffer; variant: boolean };

/** The copy for this width and format, made now if needed. null: no such image. */
async function storedVariant(id: string, width: number, format: VariantFormat): Promise<ServedImage | null> {
  const { rows } = await query<{ data: Buffer }>(
    "SELECT data FROM media_variants WHERE media_id = $1 AND width = $2 AND format = $3",
    [id, width, format],
  );
  return rows[0] ? { mime: MIME[format], data: rows[0].data, variant: true } : null;
}

export async function getImageVariant(id: string, width: number, requested: VariantFormat): Promise<ServedImage | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const stored = await storedVariant(id, width, requested);
  if (stored) return stored;

  const original = await getMedia(id);
  if (!original) return null;

  // Animated images get an animated copy (WebP, or GIF), stored under that format.
  const animated = isAnimatedImage(original.data);
  const format = animated ? animatedFormat(requested) : requested;
  if (format !== requested) {
    const copy = await storedVariant(id, width, format);
    if (copy) return copy;
  }

  const key = `${id}:${width}:${format}`;
  let job = inflight.get(key);
  if (!job) {
    job = encode(original.data, width, format, animated)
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

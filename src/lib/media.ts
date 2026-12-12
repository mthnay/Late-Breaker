import "server-only";
import { query } from "./db";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Detects the real image type from the file's first bytes (never trusts the client's MIME). */
function sniffImage(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return "image/webp";
  return null;
}

export type SaveImageResult = { id: string } | { error: string };

export async function saveImage(file: File): Promise<SaveImageResult> {
  if (file.size > MAX_IMAGE_BYTES) return { error: "Görsel en fazla 4 MB olabilir." };
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(buf);
  if (!mime) return { error: "Sadece JPG, PNG veya WebP yükleyebilirsiniz." };
  const { rows } = await query<{ id: string }>(
    "INSERT INTO media (mime, size, data) VALUES ($1, $2, $3) RETURNING id",
    [mime, buf.length, buf],
  );
  return { id: rows[0].id };
}

export async function getMedia(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await query<{ mime: string; data: Buffer }>("SELECT mime, data FROM media WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function deleteMedia(id: string) {
  await query("DELETE FROM media WHERE id = $1", [id]);
}

export const mediaUrl = (id: string | null | undefined) => (id ? `/media/${id}` : null);

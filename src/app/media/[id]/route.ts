import { getMedia, getMediaMime } from "@/lib/media";
import { getImageVariant, isImageWidth, pickFormat } from "@/lib/media-variants";

/**
 * GET /media/<uuid> — serves an uploaded image from the database.
 * GET /media/<uuid>?w=640 — the same image at most 640 px wide, as AVIF/WebP when accepted
 * (see src/lib/media-variants.ts; only the widths listed there are allowed).
 * Media rows are never modified (a new upload gets a new id), so responses can be cached forever.
 */
export async function GET(request: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params;
  const w = new URL(request.url).searchParams.get("w");

  if (w !== null) {
    const width = Number(w);
    if (!isImageWidth(width)) return new Response("Unsupported width", { status: 400 });
    // Format depends on the Accept header, so caches must keep one copy per format.
    const mime = await getMediaMime(id).catch(() => undefined);
    if (mime === undefined) return new Response("Unavailable", { status: 503 });
    if (!mime) return new Response("Not found", { status: 404 });
    const image = await getImageVariant(id, width, pickFormat(request.headers.get("accept"), mime)).catch((err) => {
      console.error("[media]", err);
      return undefined;
    });
    if (image === undefined) return new Response("Unavailable", { status: 503 });
    if (!image) return new Response("Not found", { status: 404 });
    return send(image.mime, image.data, { Vary: "Accept" });
  }

  const media = await getMedia(id).catch((err) => {
    console.error("[media]", err);
    return undefined;
  });
  if (media === undefined) return new Response("Unavailable", { status: 503 });
  if (!media) return new Response("Not found", { status: 404 });
  return send(media.mime, media.data);
}

function send(mime: string, data: Buffer, extra: Record<string, string> = {}) {
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": mime,
      "Content-Length": String(data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

import { getMedia } from "@/lib/media";

/**
 * GET /media/<uuid> — serves an uploaded image from the database.
 * Media rows are never modified (a new upload gets a new id), so responses can be cached forever.
 */
export async function GET(_request: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params;
  const media = await getMedia(id).catch((err) => {
    console.error("[media]", err);
    return undefined;
  });
  if (media === undefined) return new Response("Unavailable", { status: 503 });
  if (!media) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(media.data), {
    headers: {
      "Content-Type": media.mime,
      "Content-Length": String(media.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

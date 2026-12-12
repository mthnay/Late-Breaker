import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AlbumForm from "@/components/admin/AlbumForm";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { BackLink } from "@/components/admin/ContentList";
import PhotoUploader from "@/components/admin/PhotoUploader";
import { deletePhotoAction, savePhotosAction } from "@/app/admin/content-actions";
import { requireAdmin } from "@/lib/auth";
import { albums, listEventOptions, listPhotos } from "@/lib/gallery";
import { eventOptions } from "../options";

export const metadata: Metadata = { title: "Albümü düzenle" };

export default async function EditAlbumPage({ params }: PageProps<"/admin/gallery/[id]">) {
  await requireAdmin();
  const album = await albums.get(Number((await params).id));
  if (!album) notFound();
  const [photos, events] = await Promise.all([listPhotos(album.id), listEventOptions()]);
  const cover = photos.find((p) => p.is_cover)?.id ?? photos[0]?.id;
  return (
    <>
      <BackLink href="/admin/gallery">Galeri</BackLink>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{album.title_tr}</h1>
        {album.is_active && photos.length > 0 && (
          <a href={`/tr/gallery/${album.slug}`} target="_blank" className="text-sm text-brand-600 hover:underline">
            Sitede gör ↗
          </a>
        )}
      </div>

      <section className="mb-10 space-y-4">
        <h2 className="text-lg font-semibold">Fotoğraflar ({photos.length})</h2>
        <PhotoUploader albumId={album.id} />
        {photos.length > 0 && (
          <form action={savePhotosAction} className="space-y-4">
            <input type="hidden" name="album_id" value={album.id} />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((p) => (
                <li key={p.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
                  <input type="hidden" name="photo_id" value={p.id} />
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img src={`/media/${p.thumb_id ?? p.media_id}`} alt="" className="aspect-[4/3] w-full bg-slate-100 object-cover" />
                  <div className="space-y-2 p-3 text-sm">
                    <input name={`caption_tr_${p.id}`} defaultValue={p.caption_tr} placeholder="Açıklama (TR)" maxLength={200} className="field mt-0" />
                    <input name={`caption_en_${p.id}`} defaultValue={p.caption_en} placeholder="Caption (EN)" maxLength={200} className="field mt-0" />
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5">
                        Sıra
                        <input name={`sort_${p.id}`} type="number" defaultValue={p.sort_order} className="field mt-0 w-20 tabular-nums" />
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input type="radio" name="cover" value={p.id} defaultChecked={p.id === cover} className="accent-brand-600" />
                        Kapak
                      </label>
                      <ConfirmButton
                        message="Bu fotoğraf silinsin mi?"
                        formAction={deletePhotoAction.bind(null, album.id, p.id)}
                        className="ml-auto text-red-600 hover:text-red-800"
                      >
                        Sil
                      </ConfirmButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <button type="submit" className="btn-primary px-6 py-3">
              Açıklamaları ve sırayı kaydet
            </button>
          </form>
        )}
      </section>

      <h2 className="mb-4 text-lg font-semibold">Albüm bilgileri</h2>
      <AlbumForm
        events={eventOptions(events)}
        initial={{ ...album, event_id: album.event_id ? String(album.event_id) : "" }}
      />
    </>
  );
}

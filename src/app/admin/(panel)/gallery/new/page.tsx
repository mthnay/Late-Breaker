import type { Metadata } from "next";
import AlbumForm from "@/components/admin/AlbumForm";
import { BackLink } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { listEventOptions } from "@/lib/gallery";
import { eventOptions } from "../options";

export const metadata: Metadata = { title: "Yeni albüm" };

export default async function NewAlbumPage() {
  await requireAdmin();
  const events = eventOptions(await listEventOptions());
  return (
    <>
      <BackLink href="/admin/gallery">Galeri</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni albüm</h1>
      <p className="mb-6 max-w-2xl text-sm text-slate-500">Albümü kaydedince fotoğraf ekleme sayfasına geçersiniz.</p>
      <AlbumForm
        events={events}
        initial={{ slug: "", title_tr: "", title_en: "", description_tr: "", description_en: "", event_id: "", taken_on: new Date().toISOString().slice(0, 10), credit: "", is_active: true }}
      />
    </>
  );
}

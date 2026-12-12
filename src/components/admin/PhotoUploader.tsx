"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadPhotoAction } from "@/app/admin/content-actions";
import { resizeImage } from "./fields";

/**
 * Adds many photos at once. Each one is resized in the browser (a 2000 px copy and a 640 px thumbnail)
 * and sent on its own, so large batches never hit the upload size limit.
 */
export default function PhotoUploader({ albumId }: { albumId: number }) {
  const router = useRouter();
  const [progress, setProgress] = useState<{ done: number; total: number; failed: string[] } | null>(null);

  async function onChange(ev: React.ChangeEvent<HTMLInputElement>) {
    const input = ev.currentTarget;
    const files = [...(input.files ?? [])];
    if (!files.length) return;
    const failed: string[] = [];
    setProgress({ done: 0, total: files.length, failed });
    for (const [i, file] of files.entries()) {
      try {
        const [photo, thumb] = await Promise.all([resizeImage(file, 2000), resizeImage(file, 640, 0.78)]);
        const bitmap = await createImageBitmap(photo);
        const fd = new FormData();
        fd.set("album_id", String(albumId));
        fd.set("photo", photo);
        if (thumb !== file) fd.set("thumb", thumb);
        fd.set("width", String(bitmap.width));
        fd.set("height", String(bitmap.height));
        const res = await uploadPhotoAction(fd);
        if (!res.ok) failed.push(`${file.name}: ${res.error}`);
      } catch {
        failed.push(`${file.name}: yüklenemedi`);
      }
      setProgress({ done: i + 1, total: files.length, failed: [...failed] });
    }
    input.value = "";
    router.refresh();
  }

  const busy = progress !== null && progress.done < progress.total;
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
      <label className={`btn-primary inline-flex cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
        + Fotoğraf ekle
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onChange} disabled={busy} className="sr-only" />
      </label>
      <p className="mt-3 text-sm text-slate-500">Birden çok fotoğraf seçebilirsiniz. Fotoğraflar tarayıcıda küçültülüp tek tek yüklenir.</p>
      {progress && (
        <div className="mx-auto mt-4 max-w-md text-left text-sm" role="status">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </div>
          <p className="mt-2 text-slate-600">
            {progress.done} / {progress.total} {busy ? "yükleniyor…" : "tamamlandı"}
          </p>
          {progress.failed.map((f) => (
            <p key={f} className="text-red-600">
              {f}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

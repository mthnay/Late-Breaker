"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { saveProjectAction, type ProjectFormState } from "@/app/admin/project-actions";

export type ProjectFormValues = {
  id?: number;
  slug: string;
  client: string;
  year: number | null;
  url: string;
  tags: string[];
  image_id: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  body_tr: string;
  body_en: string;
};

const MAX_SIDE = 1600;

/** Shrinks large photos in the browser (max 1600px, WebP) so uploads stay small and pages stay fast. */
async function resizeImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 600_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

export default function ProjectForm({ initial: initialProp }: { initial: ProjectFormValues }) {
  const [state, action, pending] = useActionState<ProjectFormState, FormData>(saveProjectAction, {});
  const initial = state.values ?? initialProp;
  const e = state.errors ?? {};
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  // React clears the file input after each submit, so drop the preview of a now-unsent file.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setPreview(null);
  }
  const err = (k: keyof typeof e) => (e[k] ? <span className="mt-1 block text-red-600">{e[k]}</span> : null);
  const inv = (k: keyof typeof e) => (e[k] ? true : undefined);

  async function onImageChange(ev: ChangeEvent<HTMLInputElement>) {
    const input = ev.currentTarget;
    const file = input.files?.[0];
    if (!file) return setPreview(null);
    setProcessing(true);
    const resized = await resizeImage(file);
    const dt = new DataTransfer();
    dt.items.add(resized);
    input.files = dt.files;
    setPreview(URL.createObjectURL(resized));
    setProcessing(false);
  }

  const currentImage = preview ?? (initial.image_id ? `/media/${initial.image_id}` : null);

  return (
    <form action={action} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}

      <section className="grid gap-5 rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-medium">
          Kısa ad (URL)
          <input name="slug" defaultValue={initial.slug} required className="field font-mono" aria-invalid={inv("slug")} />
          {err("slug")}
        </label>
        <label className="text-sm font-medium">
          Müşteri
          <input name="client" defaultValue={initial.client} className="field" aria-invalid={inv("client")} />
          {err("client")}
        </label>
        <label className="text-sm font-medium">
          Yıl
          <input name="year" type="number" min={1990} max={2100} defaultValue={initial.year ?? ""} className="field" aria-invalid={inv("year")} />
          {err("year")}
        </label>
        <label className="text-sm font-medium">
          Sıra
          <input name="sort_order" type="number" defaultValue={initial.sort_order} className="field" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Proje adresi (isteğe bağlı)
          <input name="url" type="url" placeholder="https://" defaultValue={initial.url} className="field" aria-invalid={inv("url")} />
          {err("url")}
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Etiketler <span className="font-normal text-slate-500">(virgülle ayırın)</span>
          <input name="tags" defaultValue={initial.tags.join(", ")} placeholder="Next.js, E-ticaret" className="field" />
        </label>
        <div className="flex flex-wrap gap-6 text-sm font-medium sm:col-span-2 lg:col-span-4">
          <label className="flex items-center gap-2">
            <input name="is_active" type="checkbox" defaultChecked={initial.is_active} className="size-4 accent-brand-600" />
            Sitede göster
          </label>
          <label className="flex items-center gap-2">
            <input name="is_featured" type="checkbox" defaultChecked={initial.is_featured} className="size-4 accent-brand-600" />
            Ana sayfada öne çıkar
          </label>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="font-semibold">Görsel</h2>
        <div className="mt-4 flex flex-wrap items-start gap-6">
          <div className="grid aspect-[16/10] w-64 place-items-center overflow-hidden rounded-xl bg-slate-100 text-sm text-slate-400 ring-1 ring-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview / blob URL */}
            {currentImage ? <img src={currentImage} alt="" className="size-full object-cover" /> : "Görsel yok"}
          </div>
          <div className="space-y-3 text-sm">
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={onImageChange} className="block text-sm" />
            <p className="text-slate-500">JPG, PNG veya WebP. Büyük görseller otomatik küçültülür. Önerilen oran 16:10.</p>
            {processing && <p className="text-slate-500">Görsel hazırlanıyor…</p>}
            {initial.image_id && !preview && (
              <label className="flex items-center gap-2">
                <input name="remove_image" type="checkbox" className="size-4 accent-brand-600" />
                Mevcut görseli kaldır
              </label>
            )}
            {err("image")}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {(["tr", "en"] as const).map((l) => (
          <section key={l} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <h2 className="font-semibold">{l === "tr" ? "Türkçe" : "English"}</h2>
            <label className="block text-sm font-medium">
              Başlık
              <input name={`title_${l}`} defaultValue={initial[`title_${l}`]} required className="field" aria-invalid={inv(`title_${l}`)} />
              {err(`title_${l}`)}
            </label>
            <label className="block text-sm font-medium">
              Özet <span className="font-normal text-slate-500">(kartlarda görünür)</span>
              <textarea name={`summary_${l}`} defaultValue={initial[`summary_${l}`]} rows={2} required className="field" aria-invalid={inv(`summary_${l}`)} />
              {err(`summary_${l}`)}
            </label>
            <label className="block text-sm font-medium">
              Detay metni <span className="font-normal text-slate-500">(paragrafları boş satırla ayırın)</span>
              <textarea name={`body_${l}`} defaultValue={initial[`body_${l}`]} rows={8} className="field" aria-invalid={inv(`body_${l}`)} />
              {err(`body_${l}`)}
            </label>
          </section>
        ))}
      </div>

      {e.form && <p role="alert" className="text-sm text-red-600">{e.form}</p>}
      <button type="submit" disabled={pending || processing} className="btn-primary px-6 py-3">
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}

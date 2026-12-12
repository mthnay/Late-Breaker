"use client";

import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { useActionState, useState } from "react";
import { savePostAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, ImageField, Section, Select, SubmitBar, Text } from "./fields";

export type PostFormValues = {
  id?: number;
  slug: string;
  category: string;
  /** datetime-local value, Istanbul time */
  published_at: string;
  image_id: string | null;
  is_active: boolean;
  is_featured: boolean;
  video_url: string;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
};

export default function PostForm({ initial }: { initial: PostFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(savePostAction, {});
  const v = (state.values ?? initial) as PostFormValues;
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);

  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-3">
        <Text name="slug" label="Kısa ad (URL)" values={v} errors={e} required />
        <Select name="category" label="Kategori" options={POST_CATEGORY_OPTIONS} values={v} errors={e} />
        <Text name="published_at" label="Yayın tarihi" hint="ileri tarih = zamanlanmış" type="datetime-local" values={v} errors={e} required />
        <Text
          name="video_url"
          label="Video"
          hint="isteğe bağlı · YouTube veya Vimeo bağlantısı, haberin üstünde oynatılır"
          placeholder="https://www.youtube.com/watch?v=…"
          values={v}
          errors={e}
          className="sm:col-span-3"
        />
        <div className="flex flex-wrap gap-6 sm:col-span-3">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
          <Check name="is_featured" label="Manşet (ana sayfada büyük göster)" defaultChecked={v.is_featured} />
        </div>
      </Section>
      <ImageField imageId={v.image_id} error={e.image} resetKey={state} onBusyChange={setBusy} hint="Kapak fotoğrafı. Önerilen oran 16:9, yatay." />
      <Bilingual>
        {(l) => (
          <>
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required />
            <Text name={`excerpt_${l}`} label="Özet" hint="kartlarda görünür" multiline rows={2} values={v} errors={e} required />
            <Text name={`body_${l}`} label="Haber metni" hint="paragrafları boş satırla ayırın" multiline rows={10} values={v} errors={e} />
          </>
        )}
      </Bilingual>
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

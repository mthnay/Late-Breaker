"use client";

import { useActionState, useState } from "react";
import type { ContentFormState } from "@/app/admin/content-actions";
import { saveF1NoteAction } from "@/app/admin/f1-actions";
import { Bilingual, ImageField, Section, SubmitBar, Text } from "./fields";

export type F1NoteFormValues = {
  driver_id: string;
  photo_id: string | null;
  photo_credit: string;
  bio_tr: string;
  bio_en: string;
  highlight_tr: string;
  highlight_en: string;
  news_title_tr: string;
  news_title_en: string;
  news_url: string;
  press_title_tr: string;
  press_title_en: string;
  press_url: string;
  press_date: string | null;
  video_url: string;
  junior_series: string;
};

/** Extras for an F1 driver page. Name, team, age, wins, titles, teams and results come from the live data. */
export default function F1NoteForm({ initial, summary }: { initial: F1NoteFormValues; summary: string }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveF1NoteAction, {});
  const v = (state.values ?? initial) as F1NoteFormValues;
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="driver_id" value={initial.driver_id} />
      <Section title="F1 verisi">
        <p className="text-sm text-slate-600">{summary}</p>
        <p className="mt-2 text-sm text-slate-500">
          Ad, yaş, ülke, takım, galibiyet, podyum, pole, şampiyonluk, geçmiş takımlar ve son yarışlar açık F1 veri servisinden otomatik gelir. Burada
          yalnızca verinin içermediği şeyler eklenir. Boş bırakılan alanlar sayfada gösterilmez.
        </p>
      </Section>
      <ImageField
        title="Fotoğraf ya da hareketli görsel"
        imageId={v.photo_id}
        error={e.image}
        resetKey={state}
        onBusyChange={setBusy}
        aspect="aspect-[4/5]"
        animated
        hint="JPG, PNG, WebP ya da hareketli GIF / WebP (en fazla 4 MB); hareketli görseller pilot kartında oynar. Yalnızca kullanma hakkınız olan görselleri yükleyin (F1 / takım basın görselleri genellikle izin gerektirir). Kaynağı aşağıya yazın. Görsel yoksa kartta pilotun numarasıyla takım renginde hareketli bir kask gösterilir."
      />
      <Section>
        <Text name="photo_credit" label="Fotoğraf kaynağı / sahibi" hint="sitede fotoğrafın üzerinde gösterilir, ör. © Ad Soyad" values={v} errors={e} />
      </Section>
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`highlight_${l}`} label="En büyük başarısı" hint="boş bırakılırsa istatistiklerden otomatik yazılır" values={v} errors={e} />
            <Text name={`bio_${l}`} label="Biyografi" hint="paragrafları boş satırla ayırın" multiline rows={6} values={v} errors={e} />
          </div>
        )}
      </Bilingual>
      <Section title="Önemli haber">
        <div className="grid gap-5 sm:grid-cols-2">
          <Text name="news_title_tr" label="Başlık (TR)" values={v} errors={e} />
          <Text name="news_title_en" label="Başlık (EN)" values={v} errors={e} />
          <Text name="news_url" label="Bağlantı" hint="https://…" values={v} errors={e} className="sm:col-span-2" />
        </div>
      </Section>
      <Section title="Basın toplantısı">
        <div className="grid gap-5 sm:grid-cols-2">
          <Text name="press_title_tr" label="Başlık (TR)" values={v} errors={e} />
          <Text name="press_title_en" label="Başlık (EN)" values={v} errors={e} />
          <Text name="press_url" label="Bağlantı" hint="video ya da metin, https://…" values={v} errors={e} />
          <Text name="press_date" label="Tarih" type="date" values={v} errors={e} />
        </div>
      </Section>
      <Section title="Video ve önceki seriler" className="grid gap-5 lg:grid-cols-2">
        <Text name="video_url" label="Video" hint="YouTube ya da Vimeo bağlantısı; sayfada gömülü gösterilir" values={v} errors={e} />
        <Text
          name="junior_series"
          label="F1 öncesi seriler"
          hint="her satıra bir sezon: YIL | Seri | Takım | Sonuç"
          placeholder={"2019 | Formula 2 | Takım adı | 3."}
          multiline
          rows={7}
          values={v}
          errors={e}
        />
      </Section>
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

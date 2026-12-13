"use client";

import { AD_LANG_OPTIONS, AD_PLACEMENT_OPTIONS } from "@/lib/admin-options";
import { useActionState, useState } from "react";
import { saveAdAction, type ContentFormState } from "@/app/admin/content-actions";
import { Check, ImageField, Section, Select, SubmitBar, Text } from "./fields";

export type AdFormValues = {
  id?: number;
  name: string;
  placement: string;
  image_id: string | null;
  image_mobile_id: string | null;
  url: string;
  alt_tr: string;
  alt_en: string;
  lang: string;
  starts_on: string | null;
  ends_on: string | null;
  weight: number;
  is_active: boolean;
  sort_order: number;
};

export default function AdForm({ initial }: { initial: AdFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveAdAction, {});
  const v = (state.values ?? initial) as AdFormValues;
  const e = state.errors ?? {};
  const [busyA, setBusyA] = useState(false);
  const [busyB, setBusyB] = useState(false);

  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="name" label="Reklam veren / kampanya" hint="yalnızca panelde görünür" values={v} errors={e} required />
        <Select name="placement" label="Yer" options={AD_PLACEMENT_OPTIONS} values={v} errors={e} />
        <Text name="url" label="Bağlantı" placeholder="https://..." values={v} errors={e} required className="sm:col-span-2" />
        <Text name="starts_on" label="Başlangıç" hint="boş = hemen" type="date" values={v} errors={e} />
        <Text name="ends_on" label="Bitiş" hint="boş = süresiz, bu gün dahil" type="date" values={v} errors={e} />
        <Select name="lang" label="Dil" options={AD_LANG_OPTIONS} values={v} errors={e} />
        <Text name="weight" label="Ağırlık" hint="aynı yerde birden çok reklam varsa gösterim payı, 1–10" type="number" min={1} max={10} values={v} errors={e} />
        <div className="flex items-end">
          <Check name="is_active" label="Yayında" defaultChecked={v.is_active} />
        </div>
      </Section>
      <ImageField
        title="Banner (masaüstü)"
        imageId={v.image_id}
        error={e.image}
        resetKey={state}
        onBusyChange={setBusyA}
        aspect="aspect-[8/1]"
        hint="Zorunlu. Geniş banner, önerilen 1600×200 px (8:1). Metinleri büyük tutun; telefonlarda küçülür."
      />
      <ImageField
        name="image_mobile"
        title="Banner (telefon, isteğe bağlı)"
        imageId={v.image_mobile_id}
        error={e.image_mobile}
        resetKey={state}
        onBusyChange={setBusyB}
        aspect="aspect-[16/5]"
        hint="Önerilen 960×300 px (16:5). Boşsa telefonlarda da masaüstü banner gösterilir."
      />
      <Section title="Görsel açıklaması (ekran okuyucular için)" className="grid gap-5 sm:grid-cols-2">
        <Text name="alt_tr" label="Türkçe" hint="banner üzerindeki yazı" values={v} errors={e} required />
        <Text name="alt_en" label="İngilizce" hint="boşsa Türkçesi kullanılır" values={v} errors={e} />
      </Section>
      <SubmitBar pending={pending} busy={busyA || busyB} error={e.form} />
    </form>
  );
}

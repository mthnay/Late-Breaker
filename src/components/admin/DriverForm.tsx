"use client";

import { DISCIPLINE_OPTIONS } from "@/lib/admin-options";
import { useActionState, useState } from "react";
import { saveDriverAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, ImageField, Section, Select, SubmitBar, Text } from "./fields";

export type DriverFormValues = {
  id?: number;
  slug: string;
  first_name: string;
  last_name: string;
  number: number | null;
  nationality: string;
  discipline: string;
  role_tr: string;
  role_en: string;
  vehicle: string;
  bio_tr: string;
  bio_en: string;
  instagram: string;
  image_id: string | null;
  is_active: boolean;
  sort_order: number;
};

export default function DriverForm({ initial }: { initial: DriverFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveDriverAction, {});
  const v = (state.values ?? initial) as DriverFormValues;
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);

  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Text name="first_name" label="Ad" values={v} errors={e} required />
        <Text name="last_name" label="Soyad" values={v} errors={e} required />
        <Text name="slug" label="Kısa ad (URL)" hint="ör. ad-soyad" values={v} errors={e} required />
        <Text name="number" label="Yarış numarası" type="number" min={0} max={999} values={v} errors={e} />
        <Select name="discipline" label="Branş" options={DISCIPLINE_OPTIONS} values={v} errors={e} />
        <Text name="nationality" label="Ülke kodu" hint="ör. TR" maxLength={2} values={v} errors={e} />
        <Text name="vehicle" label="Motosiklet / araç" hint="ör. Yamaha R6" values={v} errors={e} />
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
        <Text name="instagram" label="Instagram" placeholder="https://instagram.com/..." values={v} errors={e} className="sm:col-span-2" />
        <div className="flex items-end sm:col-span-2">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <ImageField
        title="Fotoğraf"
        imageId={v.image_id}
        error={e.image}
        resetKey={state}
        onBusyChange={setBusy}
        aspect="aspect-[4/5]"
        hint="Dikey portre önerilir (4:5). Arka planı sade fotoğraflar en iyi sonucu verir."
      />
      <Bilingual>
        {(l) => (
          <>
            <Text name={`role_${l}`} label="Rol / sınıf" hint={l === "tr" ? "ör. Supersport 600 pilotu" : "e.g. Supersport 600 rider"} values={v} errors={e} />
            <Text name={`bio_${l}`} label="Biyografi" hint="paragrafları boş satırla ayırın" multiline rows={8} values={v} errors={e} />
          </>
        )}
      </Bilingual>
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

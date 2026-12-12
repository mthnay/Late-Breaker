"use client";

import { useActionState } from "react";
import { saveAlbumAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, Section, Select, SubmitBar, Text } from "./fields";

export type AlbumFormValues = {
  id?: number;
  slug: string;
  title_tr: string;
  title_en: string;
  description_tr: string;
  description_en: string;
  event_id: number | string | null;
  taken_on: string;
  credit: string;
  is_active: boolean;
};

export default function AlbumForm({ initial, events }: { initial: AlbumFormValues; events: readonly (readonly [string, string])[] }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveAlbumAction, {});
  const v = (state.values ?? initial) as AlbumFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Text name="slug" label="Kısa ad (URL)" placeholder="ör. istanbul-park-pist-gunu-mayis" values={v} errors={e} required />
        <Text name="taken_on" label="Tarih" type="date" values={v} errors={e} required />
        <Select name="event_id" label="Bağlı etkinlik" options={[["", "— yok —"], ...events]} values={v} errors={e} />
        <Text name="credit" label="Fotoğraflar" hint="fotoğrafçı" placeholder="ör. Foto: Ali Veli" values={v} errors={e} />
        <div className="sm:col-span-4">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <Bilingual>
        {(l) => (
          <>
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required />
            <Text name={`description_${l}`} label="Açıklama" multiline rows={3} values={v} errors={e} />
          </>
        )}
      </Bilingual>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

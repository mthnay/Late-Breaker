"use client";

import { DISCIPLINE_OPTIONS } from "@/lib/admin-options";
import { useActionState } from "react";
import { saveAthleteAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, Section, Select, SubmitBar, Text } from "./fields";

export type AthleteFormValues = {
  id?: number;
  slug: string;
  name: string;
  nationality: string;
  discipline: string;
  series: string;
  team_name: string;
  number: number | null;
  note_tr: string;
  note_en: string;
  source_url: string;
  checked_on: string | null;
  is_active: boolean;
  sort_order: number;
};

export default function AthleteForm({ initial }: { initial: AthleteFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveAthleteAction, {});
  const v = (state.values ?? initial) as AthleteFormValues;
  const e = state.errors ?? {};

  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Text name="name" label="Ad soyad" values={v} errors={e} required className="sm:col-span-2" />
        <Text name="slug" label="Kısa ad" hint="ör. ad-soyad" values={v} errors={e} required />
        <Text name="nationality" label="Ülke kodu" hint="ör. TR" maxLength={2} values={v} errors={e} />
        <Select name="discipline" label="Branş" options={DISCIPLINE_OPTIONS} values={v} errors={e} />
        <Text name="series" label="Seri / şampiyona" hint="ör. MotoGP" values={v} errors={e} />
        <Text name="team_name" label="Takımı" hint="sporcunun kendi takımı" values={v} errors={e} />
        <Text name="number" label="Yarış numarası" type="number" min={0} max={999} values={v} errors={e} />
        <Text
          name="source_url"
          label="Kaynak"
          hint="bilgiyi doğruladığınız sayfa"
          placeholder="https://"
          values={v}
          errors={e}
          className="sm:col-span-2"
        />
        <Text name="checked_on" label="Kontrol tarihi" type="date" values={v} errors={e} />
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
        <div className="sm:col-span-4">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <p className="text-sm text-slate-500">
        Bu sporcular takımımızın üyesi değildir; sayfada bu açıkça belirtilir. Telif nedeniyle fotoğraf eklenmez. Kadrolar her
        sezon değiştiği için bilgileri sezon başında kontrol edip tarihi güncelleyin.
      </p>
      <Bilingual>
        {(l) => (
          <Text
            name={`note_${l}`}
            label="Kısa not"
            hint={l === "tr" ? "ör. 2026 MotoGP şampiyonu" : "e.g. 2026 MotoGP champion"}
            multiline
            rows={3}
            values={v}
            errors={e}
          />
        )}
      </Bilingual>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

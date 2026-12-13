"use client";

import { useActionState, useState } from "react";
import { saveRiderAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, ImageField, Section, SubmitBar, Text } from "./fields";

export type RiderFormValues = {
  id?: number | null;
  motogp_id: number | null;
  slug: string;
  name: string;
  nationality: string;
  series: string;
  team_name: string;
  number: number | null;
  birth_date: string | null;
  birth_place: string;
  photo_id: string | null;
  photo_credit: string;
  bio_tr: string;
  bio_en: string;
  wins: string;
  seasons: string;
  is_active: boolean;
  sort_order: number;
};

/** For a MotoGP rider only the photo, bio, order and visibility are editable; everything else comes from the API. */
export default function RiderForm({ initial }: { initial: RiderFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveRiderAction, {});
  const v = (state.values ?? initial) as RiderFormValues;
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);
  const api = initial.motogp_id !== null;

  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      {api && <input type="hidden" name="motogp_id" value={initial.motogp_id!} />}
      {api ? (
        <Section title="MotoGP verisi">
          <p className="text-sm text-slate-600">
            {initial.name} · {initial.series} · {initial.team_name}
            {initial.number !== null && ` · #${initial.number}`}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            İsim, takım, sezonlar, galibiyetler ve dönüm noktaları MotoGP&apos;nin herkese açık veri servisinden otomatik gelir. Burada yalnızca fotoğraf,
            biyografi, sıra ve görünürlük ayarlanır. Biyografi boş bırakılırsa istatistiklerden kısa bir biyografi otomatik yazılır.
          </p>
          <div className="mt-4 flex flex-wrap gap-6">
            <Text name="sort_order" label="Sıra" hint="küçük olan önce" type="number" values={v} errors={e} />
            <div className="flex items-end">
              <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
            </div>
          </div>
        </Section>
      ) : (
        <Section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Text name="name" label="Ad soyad" values={v} errors={e} required className="sm:col-span-2" />
          <Text name="slug" label="Kısa ad (URL)" hint="ör. ad-soyad" values={v} errors={e} required />
          <Text name="nationality" label="Ülke kodu" hint="ör. TR" maxLength={2} values={v} errors={e} />
          <Text name="series" label="Seri" hint="ör. WorldSBK" values={v} errors={e} />
          <Text name="team_name" label="Takım" values={v} errors={e} />
          <Text name="number" label="Yarış numarası" type="number" min={0} max={999} values={v} errors={e} />
          <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
          <Text name="birth_date" label="Doğum tarihi" type="date" values={v} errors={e} />
          <Text name="birth_place" label="Doğum yeri" hint="ör. Alanya" values={v} errors={e} />
          <div className="flex items-end sm:col-span-2">
            <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
          </div>
        </Section>
      )}
      <ImageField
        title="Fotoğraf"
        imageId={v.photo_id}
        error={e.image}
        resetKey={state}
        onBusyChange={setBusy}
        aspect="aspect-[4/5]"
        hint="Dikey portre önerilir (4:5). Yalnızca kullanma hakkınız olan fotoğrafları yükleyin ve kaynağını aşağıya yazın."
      />
      <Section>
        <Text name="photo_credit" label="Fotoğraf kaynağı / sahibi" hint="sitede fotoğrafın üzerinde gösterilir, ör. © Ad Soyad" values={v} errors={e} />
      </Section>
      <Bilingual>
        {(l) => <Text name={`bio_${l}`} label="Biyografi" hint="boş bırakılırsa otomatik; paragrafları boş satırla ayırın" multiline rows={7} values={v} errors={e} />}
      </Bilingual>
      {!api && (
        <Section title="Yarışlar ve sezonlar" className="grid gap-5 lg:grid-cols-2">
          <Text
            name="wins"
            label="Kazandığı yarışlar"
            hint="her satıra bir yarış: YIL | Pist | Seri | Yarış adı"
            placeholder={"2024 | Pist adı | Seri | Yarış adı"}
            multiline
            rows={8}
            values={v}
            errors={e}
          />
          <Text
            name="seasons"
            label="Sezonlar"
            hint="her satıra bir sezon: YIL | Seri | galibiyet | podyum | şampiyona sırası"
            placeholder={"2024 | Seri | 3 | 8 | 2"}
            multiline
            rows={8}
            values={v}
            errors={e}
          />
        </Section>
      )}
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

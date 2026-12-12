"use client";

import { useActionState } from "react";
import { savePackageAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, Section, SubmitBar, Text } from "./fields";

export type PackageFormValues = {
  id?: number;
  name_tr: string;
  name_en: string;
  price_tr: string;
  price_en: string;
  benefits_tr: string;
  benefits_en: string;
  is_featured: boolean;
  sort_order: number;
  is_active: boolean;
};

export default function PackageForm({ initial }: { initial: PackageFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(savePackageAction, {});
  const v = (state.values ?? initial) as PackageFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="flex flex-wrap items-end gap-6">
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} className="w-28" />
        <Check name="is_featured" label="Öne çıkar (en çok önerilen paket)" defaultChecked={v.is_featured} />
        <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
      </Section>
      <Bilingual>
        {(l) => (
          <>
            <Text name={`name_${l}`} label={l === "tr" ? "Paket adı" : "Package name"} placeholder={l === "tr" ? "ör. Ana sponsor" : "e.g. Title partner"} values={v} errors={e} required />
            <Text name={`price_${l}`} label={l === "tr" ? "Fiyat etiketi" : "Price label"} hint="boşsa 'teklif alın' yazar" placeholder={l === "tr" ? "ör. Sezonluk 250.000 ₺'den" : "e.g. From ₺250,000 / season"} values={v} errors={e} />
            <Text name={`benefits_${l}`} label={l === "tr" ? "Neler dahil" : "What's included"} hint="her satıra bir madde" multiline rows={8} values={v} errors={e} />
          </>
        )}
      </Bilingual>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

"use client";

import { SPONSOR_TIER_OPTIONS } from "@/lib/admin-options";
import { useActionState, useState } from "react";
import { saveSponsorAction, type ContentFormState } from "@/app/admin/content-actions";
import { Check, ImageField, Section, Select, SubmitBar, Text } from "./fields";

export type SponsorFormValues = {
  id?: number;
  name: string;
  url: string;
  tier: string;
  logo_id: string | null;
  is_active: boolean;
  sort_order: number;
};

export default function SponsorForm({ initial }: { initial: SponsorFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveSponsorAction, {});
  const v = (state.values ?? initial) as SponsorFormValues;
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);

  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Text name="name" label="Ad" values={v} errors={e} required />
        <Text name="url" label="Web adresi" placeholder="https://" values={v} errors={e} />
        <Select name="tier" label="Seviye" options={SPONSOR_TIER_OPTIONS} values={v} errors={e} />
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
        <div className="sm:col-span-4">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <ImageField
        name="logo"
        title="Logo"
        imageId={v.logo_id}
        error={e.logo}
        resetKey={state}
        onBusyChange={setBusy}
        aspect="aspect-[3/2]"
        contain
        hint="Şeffaf arka planlı PNG veya WebP önerilir. Sitede koyu zemin üzerinde beyaz tonlarda gösterilir."
      />
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

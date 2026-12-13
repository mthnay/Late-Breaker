"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { saveCampaignAction, testCampaignAction, type TestState } from "@/app/admin/campaign-actions";
import type { ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Section, Select, SubmitBar, Text } from "./fields";

export type CampaignFormValues = {
  id?: number | null;
  audience: string;
  subject_tr: string;
  subject_en: string;
  body_tr: string;
  body_en: string;
};

export function CampaignForm({ initial, audiences }: { initial: CampaignFormValues; audiences: { value: string; label: string; note: string; size: number }[] }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveCampaignAction, {});
  const v = (state.values ?? initial) as CampaignFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Section title="Kime">
        <Select name="audience" label="Alıcı grubu" options={audiences.map((a) => [a.value, `${a.label} (${a.size})`] as const)} values={v} errors={e} />
        <ul className="mt-3 space-y-1 text-xs text-slate-500">
          {audiences.map((a) => (
            <li key={a.value}>
              <strong className="font-medium text-slate-700">{a.label}:</strong> {a.note}
            </li>
          ))}
        </ul>
      </Section>
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`subject_${l}`} label="Konu" values={v} errors={e} required={l === "tr"} hint={l === "en" ? "boşsa İngilizce tercih edenlere de Türkçe gider" : undefined} />
            <Text
              name={`body_${l}`}
              label="Metin"
              hint="paragraflar boş satırla; ## ara başlık, - liste, > alıntı, **kalın**, [bağlantı](https://…) ya da sitedeki bir yol, ör. [takvim](/tr/f1)"
              multiline
              rows={14}
              values={v}
              errors={e}
              required={l === "tr"}
            />
          </div>
        )}
      </Bilingual>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

export function TestSendForm({ id, defaultTo }: { id: number; defaultTo: string }) {
  const [state, action, pending] = useActionState<TestState, FormData>(testCampaignAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="id" value={id} />
      <label className="text-sm font-medium">
        Deneme adresi
        <input name="to" type="email" defaultValue={defaultTo} required className="field w-72" />
      </label>
      <label className="text-sm font-medium">
        Dil
        <select name="locale" className="field">
          <option value="tr">Türkçe</option>
          <option value="en">English</option>
        </select>
      </label>
      <button type="submit" disabled={pending} className="rounded-lg px-4 py-2.5 text-sm font-medium ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">
        {pending ? "Gönderiliyor…" : "Deneme gönder"}
      </button>
      {state.ok && <p className="text-sm text-emerald-700">Gönderildi. Gelen kutunuza bakın.</p>}
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}

/** Refreshes the page every few seconds while a send is running, so the numbers move. */
export function LiveRefresh({ every = 4000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), every);
    return () => clearInterval(t);
  }, [router, every]);
  return null;
}

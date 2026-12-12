"use client";

import { useActionState } from "react";
import { saveServiceAction, type ServiceFormState } from "@/app/admin/actions";
import { SERVICE_ICONS } from "@/lib/icons";

export type ServiceFormValues = {
  id?: number;
  slug: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  features_tr: string[];
  features_en: string[];
  price_tr: string;
  price_en: string;
};

export default function ServiceForm({ initial: initialProp }: { initial: ServiceFormValues }) {
  const [state, action, pending] = useActionState<ServiceFormState, FormData>(saveServiceAction, {});
  const initial = state.values ?? initialProp;
  const e = state.errors ?? {};
  const err = (k: keyof typeof e) => (e[k] ? <p className="mt-1 text-sm text-red-600">{e[k]}</p> : null);

  return (
    <form action={action} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}

      <section className="grid gap-5 rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:grid-cols-3">
        <label className="text-sm font-medium">
          Kısa ad (URL)
          <input name="slug" defaultValue={initial.slug} required className="field font-mono" aria-invalid={!!e.slug || undefined} />
          {err("slug")}
        </label>
        <label className="text-sm font-medium">
          İkon
          <select name="icon" defaultValue={initial.icon} className="field">
            {Object.entries(SERVICE_ICONS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          {err("icon")}
        </label>
        <label className="text-sm font-medium">
          Sıra
          <input name="sort_order" type="number" defaultValue={initial.sort_order} className="field" />
        </label>
        <label className="flex items-center gap-3 text-sm font-medium sm:col-span-3">
          <input name="is_active" type="checkbox" defaultChecked={initial.is_active} className="size-4 accent-brand-600" />
          Sitede göster
        </label>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {(["tr", "en"] as const).map((l) => (
          <section key={l} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <h2 className="font-semibold">{l === "tr" ? "Türkçe" : "English"}</h2>
            <label className="block text-sm font-medium">
              Başlık
              <input name={`title_${l}`} defaultValue={initial[`title_${l}`]} required className="field" aria-invalid={!!e[`title_${l}`] || undefined} />
              {err(`title_${l}`)}
            </label>
            <label className="block text-sm font-medium">
              Özet
              <textarea name={`summary_${l}`} defaultValue={initial[`summary_${l}`]} rows={3} required className="field" aria-invalid={!!e[`summary_${l}`] || undefined} />
              {err(`summary_${l}`)}
            </label>
            <label className="block text-sm font-medium">
              Fiyat etiketi <span className="font-normal text-slate-500">(isteğe bağlı, ör. {l === "tr" ? "Kişi başı 4.500 ₺'den" : "From ₺4,500 per person"})</span>
              <input name={`price_${l}`} defaultValue={initial[`price_${l}`]} className="field" aria-invalid={!!e[`price_${l}`] || undefined} />
              {err(`price_${l}`)}
            </label>
            <label className="block text-sm font-medium">
              İçerik / özellikler <span className="font-normal text-slate-500">(her satıra bir tane)</span>
              <textarea name={`features_${l}`} defaultValue={initial[`features_${l}`].join("\n")} rows={5} className="field" />
            </label>
          </section>
        ))}
      </div>

      {e.form && <p role="alert" className="text-sm text-red-600">{e.form}</p>}
      <button type="submit" disabled={pending} className="btn-primary px-6 py-3">
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}

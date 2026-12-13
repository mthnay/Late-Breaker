"use client";

import { useActionState } from "react";
import { saveTemplateAction, type TemplateFormState } from "@/app/admin/news-actions";
import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { Bilingual, Section, Select, SubmitBar, Text } from "./fields";

export type TemplateValues = {
  id?: number | null;
  name: string;
  description: string;
  category: string;
  sort_order: number;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
};

export default function TemplateForm({ initial }: { initial: TemplateValues }) {
  const [state, action, pending] = useActionState<TemplateFormState, FormData>(saveTemplateAction, {});
  const v = (state.values ?? initial) as Record<string, unknown>;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <Section className="grid gap-5 sm:grid-cols-6">
        <Text name="name" label="Şablon adı" values={v} errors={e} required className="sm:col-span-3" />
        <Select name="category" label="Kategori" options={POST_CATEGORY_OPTIONS} values={v} errors={e} className="sm:col-span-2" />
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} className="sm:col-span-1" />
        <Text name="description" label="Açıklama" hint="seçim ekranında görünür" values={v} errors={e} className="sm:col-span-6" />
      </Section>
      <p className="text-sm text-slate-500">
        Her haberde değişecek yerleri <code className="rounded bg-slate-100 px-1">[PİLOT ADI]</code> gibi köşeli parantez ve büyük harfle yazın: editörde
        sarı etiket olarak görünür ve doldurulmadan haber yayına gönderilemez. Biçim:{" "}
        <code className="rounded bg-slate-100 px-1">## ara başlık</code>, <code className="rounded bg-slate-100 px-1">- madde</code>,{" "}
        <code className="rounded bg-slate-100 px-1">&gt; alıntı</code>, <code className="rounded bg-slate-100 px-1">**kalın**</code>,{" "}
        <code className="rounded bg-slate-100 px-1">[metin](https://…)</code>.
      </p>
      <Bilingual>
        {(l) => (
          <>
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} />
            <Text name={`excerpt_${l}`} label="Özet" values={v} errors={e} multiline rows={2} />
            <Field name={`body_${l}`} values={v} error={e[`body_${l}`]} />
          </>
        )}
      </Bilingual>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

function Field({ name, values, error }: { name: string; values: Record<string, unknown>; error?: string }) {
  return (
    <label className="block text-sm font-medium">
      Metin
      <textarea name={name} defaultValue={String(values[name] ?? "")} rows={16} className="field font-mono text-[13px] leading-6" />
      {error && <span className="mt-1 block text-red-600">{error}</span>}
    </label>
  );
}

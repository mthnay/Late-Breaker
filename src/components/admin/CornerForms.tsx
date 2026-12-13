"use client";

import { useActionState, useState } from "react";
import type { ContentFormState } from "@/app/admin/content-actions";
import { saveGossipAction, savePaperAction, saveVideoAction } from "@/app/admin/f1-actions";
import { Bilingual, Check, ImageField, Section, SubmitBar, Text } from "./fields";

export type GossipFormValues = {
  id?: number | null;
  title_tr: string;
  title_en: string;
  body_tr: string;
  body_en: string;
  source_name: string;
  source_url: string;
  published_on: string;
  is_active: boolean;
};

export function GossipForm({ initial }: { initial: GossipFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveGossipAction, {});
  const v = (state.values ?? initial) as GossipFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Section>
        <p className="text-sm text-amber-800">
          Bu köşedeki her yazı sitede &quot;doğrulanmamış söylenti&quot; uyarısıyla gösterilir. Yalnızca başka bir yayın organında çıkmış söylentileri, kaynağını
          belirterek kendi cümlelerinizle özetleyin. Kişilerin özel hayatı, sağlığı ya da suç isnadı içeren iddiaları yazmayın.
        </p>
      </Section>
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required={l === "tr"} />
            <Text name={`body_${l}`} label="Kısa özet" multiline rows={5} values={v} errors={e} />
          </div>
        )}
      </Bilingual>
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="source_name" label="Kaynak adı" hint="ör. yayın organının adı" values={v} errors={e} />
        <Text name="source_url" label="Kaynak bağlantısı" hint="zorunlu, https://…" values={v} errors={e} required />
        <Text name="published_on" label="Tarih" type="date" values={v} errors={e} required />
        <div className="flex items-end">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

export type VideoFormValues = { id?: number | null; url: string; title_tr: string; title_en: string; published_on: string; is_active: boolean };

export function VideoForm({ initial }: { initial: VideoFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveVideoAction, {});
  const v = (state.values ?? initial) as VideoFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Section>
        <Text
          name="url"
          label="Video bağlantısı"
          hint="YouTube (video ya da Shorts), Vimeo ya da Instagram gönderisi / Reels. Video sitede kendi oynatıcısıyla, ziyaretçi tıklayınca açılır."
          values={v}
          errors={e}
          required
        />
      </Section>
      <Bilingual>{(l) => <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required={l === "tr"} />}</Bilingual>
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="published_on" label="Tarih" type="date" values={v} errors={e} required />
        <div className="flex items-end">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

export type PaperFormValues = {
  id?: number | null;
  week_of: string;
  title_tr: string;
  title_en: string;
  lead_tr: string;
  lead_en: string;
  items_tr: string;
  items_en: string;
  image_id: string | null;
  is_active: boolean;
};

export function PaperForm({ initial }: { initial: PaperFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(savePaperAction, {});
  const [busy, setBusy] = useState(false);
  const v = (state.values ?? initial) as PaperFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`title_${l}`} label="Manşet" values={v} errors={e} required={l === "tr"} />
            <Text name={`lead_${l}`} label="Giriş (kısa)" multiline rows={3} values={v} errors={e} />
            <Text name={`items_${l}`} label="Haberler" hint="Her satıra bir haber: Başlık | kısa metin (metin isteğe bağlı)" multiline rows={8} values={v} errors={e} />
          </div>
        )}
      </Bilingual>
      <ImageField
        title="Gazeteci çocuk çizimi"
        imageId={v.image_id}
        error={e.image}
        resetKey={state}
        onBusyChange={setBusy}
        aspect="aspect-square"
        hint="İsteğe bağlı. Şeffaf arka planlı PNG en iyi sonucu verir; sitede hafifçe sallanarak gazete satar. Boşsa en son çizim, o da yoksa sitenin kendi çizimi kullanılır."
      />
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="week_of" label="Hafta (pazartesi)" type="date" values={v} errors={e} required />
        <div className="flex items-end">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

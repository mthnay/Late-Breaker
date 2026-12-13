"use client";

import { useActionState } from "react";
import type { ContentFormState } from "@/app/admin/content-actions";
import {
  saveBulletinAction,
  saveLegalAction,
  saveQuizDriverAction,
  saveQuizQuestionAction,
  saveSeriesAction,
  type LegalFormState,
} from "@/app/admin/site-content-actions";
import { TRAIT_LABELS, TRAITS } from "@/lib/quiz";
import { Bilingual, Check, Section, SubmitBar, Text } from "./fields";

const TRAIT_HINT = TRAITS.map((t) => `${t} = ${TRAIT_LABELS[t]}`).join(", ");

/* ---------- Series ---------- */

export type SeriesFormValues = {
  id?: number | null;
  slug: string;
  sort_order: number;
  is_active: boolean;
  name_tr: string;
  name_en: string;
  short_name: string;
  color: string;
  live_path: string;
  /** Comma-separated in the form. */
  match_words: string;
  blurb_tr: string;
  blurb_en: string;
};

export function SeriesForm({ initial }: { initial: SeriesFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveSeriesAction, {});
  const v = (state.values ?? initial) as SeriesFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`name_${l}`} label="Ad" hint="ör. Ralli" values={v} errors={e} required={l === "tr"} />
            <Text name={`blurb_${l}`} label="Kısa açıklama" multiline rows={3} values={v} errors={e} />
          </div>
        )}
      </Bilingual>
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="slug" label="Kısa ad (adres)" hint="/series/… için, ör. ralli" values={v} errors={e} required />
        <Text name="short_name" label="Etiket" hint="seri çubuğunda görünür, ör. WRC" values={v} errors={e} required />
        <Text name="color" label="Renk" hint="#rrggbb" values={v} errors={e} required />
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
        <Text
          name="live_path"
          label="Canlı bölüm yolu"
          hint='serinin kendi bölümü varsa, ör. /f1; boşsa "yakında" sayfası açılır'
          values={v}
          errors={e}
        />
        <Text
          name="match_words"
          label="Eşleşen kelimeler"
          hint="virgülle; takip edilen sporcunun seri alanında geçerse bu seride listelenir"
          values={v}
          errors={e}
        />
        <div className="flex items-end">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
      </Section>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

/* ---------- Quiz ---------- */

export type QuizDriverFormValues = {
  id?: number | null;
  driver_id: string;
  sort_order: number;
  is_active: boolean;
  name: string;
  team: string;
  /** "attack:3, grit:2" in the form. */
  profile: string;
  blurb_tr: string;
  blurb_en: string;
};

export function QuizDriverForm({ initial }: { initial: QuizDriverFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveQuizDriverAction, {});
  const v = (state.values ?? initial) as QuizDriverFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="name" label="Pilot adı" values={v} errors={e} required />
        <Text name="driver_id" label="F1 pilot kimliği" hint="pilot sayfasının adresindeki, ör. max_verstappen" values={v} errors={e} required />
        <Text name="team" label="Takım kimliği" hint="renk için, ör. red_bull, ferrari, mclaren" values={v} errors={e} />
        <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
        <Text name="profile" label="Özellik puanları" hint={TRAIT_HINT} className="sm:col-span-2" values={v} errors={e} required />
      </Section>
      <Bilingual>{(l) => <Text name={`blurb_${l}`} label="Sonuç metni" multiline rows={4} values={v} errors={e} required={l === "tr"} />}</Bilingual>
      <Section>
        <Check name="is_active" label="Testte kullan" defaultChecked={v.is_active} />
      </Section>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

export type QuizQuestionFormValues = {
  id?: number | null;
  sort_order: number;
  is_active: boolean;
  question_tr: string;
  question_en: string;
  /** One answer per line: "Türkçe | English | attack:2, grit:1". */
  answers: string;
};

export function QuizQuestionForm({ initial }: { initial: QuizQuestionFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveQuizQuestionAction, {});
  const v = (state.values ?? initial) as QuizQuestionFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Bilingual>{(l) => <Text name={`question_${l}`} label="Soru" values={v} errors={e} required />}</Bilingual>
      <Section className="space-y-5">
        <Text
          name="answers"
          label="Cevaplar"
          hint={`her satıra bir cevap: Türkçe | English | puanlar. Puanlar: ${TRAIT_HINT}`}
          multiline
          rows={6}
          values={v}
          errors={e}
          required
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Text name="sort_order" label="Sıra" type="number" values={v} errors={e} />
          <div className="flex items-end">
            <Check name="is_active" label="Testte sor" defaultChecked={v.is_active} />
          </div>
        </div>
      </Section>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

/* ---------- Legal pages ---------- */

export type LegalFormValues = {
  kind: "privacy" | "cookies";
  title_tr: string;
  title_en: string;
  intro_tr: string;
  intro_en: string;
  body_tr: string;
  body_en: string;
};

export function LegalForm({ initial }: { initial: LegalFormValues }) {
  const [state, action, pending] = useActionState<LegalFormState, FormData>(saveLegalAction, {});
  const v = (state.values ?? initial) as LegalFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="kind" value={v.kind} />
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required />
            <Text name={`intro_${l}`} label="Giriş" multiline rows={3} values={v} errors={e} />
            <Text name={`body_${l}`} label="Metin" multiline rows={18} values={v} errors={e} required />
          </div>
        )}
      </Bilingual>
      <div className="flex flex-wrap items-center gap-4">
        <SubmitBar pending={pending} error={e.form} />
        {state.saved && !pending && (
          <p role="status" className="text-sm text-emerald-700">
            Kaydedildi; sitede görünüyor.
          </p>
        )}
      </div>
    </form>
  );
}

/* ---------- Members' bulletin ---------- */

export type BulletinFormValues = {
  id?: number | null;
  slug: string;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  body_tr: string;
  body_en: string;
  /** datetime-local in Turkey time */
  published_at: string;
  is_active: boolean;
};

export function BulletinForm({ initial }: { initial: BulletinFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveBulletinAction, {});
  const v = (state.values ?? initial) as BulletinFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <Bilingual>
        {(l) => (
          <div className="space-y-5">
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required={l === "tr"} />
            <Text name={`summary_${l}`} label="Kısa özet" hint="listede başlığın altında görünür" multiline rows={2} values={v} errors={e} />
            <Text
              name={`body_${l}`}
              label="Yazı"
              hint="paragraflar boş satırla; ## ara başlık, - liste, > alıntı, **kalın**, [bağlantı](https://…)"
              multiline
              rows={16}
              values={v}
              errors={e}
              required={l === "tr"}
            />
          </div>
        )}
      </Bilingual>
      <Section className="grid gap-5 sm:grid-cols-2">
        <Text name="slug" label="Kısa ad (adres)" hint="/account/bulletin/… için, ör. bahreyn-oncesi" values={v} errors={e} required />
        <Text name="published_at" label="Yayın zamanı" hint="Türkiye saati; ileri bir tarih seçilirse o an üyelere açılır" type="datetime-local" values={v} errors={e} required />
        <div className="flex items-end">
          <Check name="is_active" label="Yayında" defaultChecked={v.is_active} />
        </div>
      </Section>
      <SubmitBar pending={pending} error={e.form} />
    </form>
  );
}

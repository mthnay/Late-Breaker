"use client";

import { EVENT_KIND_OPTIONS, EVENT_DISCIPLINE_OPTIONS } from "@/lib/admin-options";
import { useActionState, useState } from "react";
import { saveEventAction, type ContentFormState } from "@/app/admin/content-actions";
import { Bilingual, Check, ImageField, Section, Select, SubmitBar, Text } from "./fields";

const STATUS_OPTIONS = [
  ["finished", "Bitirdi"],
  ["dnf", "DNF"],
  ["dns", "DNS"],
  ["dsq", "DSQ"],
] as const;

/** Points for P1, P2, … (the common 25-20-16 scale); editable per row after filling. */
const POINT_SCALE = [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export type ResultDraft = {
  driver_id: number | null;
  driver_name: string;
  team_name: string;
  class: string;
  position: number | null;
  status: string;
  time_text: string;
  points: number;
};

export type DriverOption = { id: number; first_name: string; last_name: string; number: number | null };

export type EventFormValues = {
  id?: number;
  slug: string;
  kind: string;
  discipline: string;
  starts_at: string;
  ends_at: string;
  venue: string;
  city: string;
  country: string;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  body_tr: string;
  body_en: string;
  registration_url: string;
  image_id: string | null;
  is_active: boolean;
  results: ResultDraft[];
};

const emptyRow = (cls = ""): ResultDraft => ({
  driver_id: null,
  driver_name: "",
  team_name: "",
  class: cls,
  position: null,
  status: "finished",
  time_text: "",
  points: 0,
});

function ResultsEditor({ initial, drivers, error }: { initial: ResultDraft[]; drivers: DriverOption[]; error?: string }) {
  const [rows, setRows] = useState<ResultDraft[]>(initial);
  const update = (i: number, patch: Partial<ResultDraft>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows((rs) => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const fillPoints = () =>
    setRows((rs) =>
      rs.map((r) => ({ ...r, points: r.status === "finished" && r.position ? (POINT_SCALE[r.position - 1] ?? 0) : 0 })),
    );
  const numberOrNull = (v: string) => (v === "" ? null : Number(v));
  const cell = "w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500";

  return (
    <Section title="Sonuçlar">
      <input type="hidden" name="results" value={JSON.stringify(rows)} />
      <p className="-mt-2 mb-4 text-sm text-slate-500">
        Takım sporcularını listeden seçin; diğer katılımcılar için &quot;Takım dışı&quot; seçip ismini yazın. Puan durumu bu
        tablodan otomatik hesaplanır. Sınıf alanı (ör. Supersport 600) aynı yarıştaki farklı kategorileri ayırır.
      </p>
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="w-16 pb-2 font-medium">Sıra</th>
                <th className="pb-2 font-medium">Sporcu</th>
                <th className="pb-2 font-medium">Takım</th>
                <th className="w-36 pb-2 font-medium">Sınıf</th>
                <th className="w-24 pb-2 font-medium">Durum</th>
                <th className="w-28 pb-2 font-medium">Süre / fark</th>
                <th className="w-20 pb-2 font-medium">Puan</th>
                <th className="w-24 pb-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="align-top">
                  <td className="py-1 pr-2">
                    <input aria-label="Sıra" type="number" min={1} value={r.position ?? ""} onChange={(e) => update(i, { position: numberOrNull(e.target.value) })} className={cell} />
                  </td>
                  <td className="space-y-1 py-1 pr-2">
                    <select
                      aria-label="Sporcu"
                      value={r.driver_id ?? ""}
                      onChange={(e) => update(i, { driver_id: numberOrNull(e.target.value) })}
                      className={cell}
                    >
                      <option value="">Takım dışı (isim yazın)</option>
                      {drivers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.number !== null ? `#${d.number} ` : ""}
                          {d.first_name} {d.last_name}
                        </option>
                      ))}
                    </select>
                    {r.driver_id === null && (
                      <input aria-label="Sporcu adı" placeholder="Ad Soyad" value={r.driver_name} onChange={(e) => update(i, { driver_name: e.target.value })} className={cell} />
                    )}
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Takım" value={r.team_name} onChange={(e) => update(i, { team_name: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Sınıf" value={r.class} onChange={(e) => update(i, { class: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <select aria-label="Durum" value={r.status} onChange={(e) => update(i, { status: e.target.value })} className={cell}>
                      {STATUS_OPTIONS.map(([v, t]) => (
                        <option key={v} value={v}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Süre" placeholder="+1.234" value={r.time_text} onChange={(e) => update(i, { time_text: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Puan" type="number" step="0.5" value={r.points} onChange={(e) => update(i, { points: Number(e.target.value) || 0 })} className={cell} />
                  </td>
                  <td className="py-1 whitespace-nowrap">
                    <button type="button" onClick={() => move(i, -1)} className="px-1.5 text-slate-500 hover:text-slate-900" aria-label="Yukarı taşı">
                      ↑
                    </button>
                    <button type="button" onClick={() => move(i, 1)} className="px-1.5 text-slate-500 hover:text-slate-900" aria-label="Aşağı taşı">
                      ↓
                    </button>
                    <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="px-1.5 text-red-600 hover:text-red-800" aria-label="Satırı sil">
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, { ...emptyRow(rs.at(-1)?.class), position: (rs.at(-1)?.position ?? 0) + 1 }])}
          className="btn-ghost px-3 py-1.5"
        >
          + Satır ekle
        </button>
        {rows.length > 0 && (
          <button type="button" onClick={fillPoints} className="btn-ghost px-3 py-1.5" title="25-20-16-13-11-10-9-8-7-6-5-4-3-2-1">
            Puanları sıraya göre doldur
          </button>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </Section>
  );
}

export default function EventForm({ initial, drivers }: { initial: EventFormValues; drivers: DriverOption[] }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveEventAction, {});
  const v = (state.values ?? initial) as EventFormValues;
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);

  return (
    <form action={action} className="space-y-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <Section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Text name="slug" label="Kısa ad (URL)" values={v} errors={e} required />
        <Select name="kind" label="Tür" options={EVENT_KIND_OPTIONS} values={v} errors={e} />
        <Select name="discipline" label="Branş" options={EVENT_DISCIPLINE_OPTIONS} values={v} errors={e} />
        <div className="flex items-end">
          <Check name="is_active" label="Sitede göster" defaultChecked={v.is_active} />
        </div>
        <Text name="starts_at" label="Başlangıç" hint="Türkiye saati" type="datetime-local" values={v} errors={e} required />
        <Text name="ends_at" label="Bitiş" hint="isteğe bağlı" type="datetime-local" values={v} errors={e} />
        <Text name="venue" label="Pist / mekân" placeholder="ör. İstanbul Park" values={v} errors={e} />
        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <Text name="city" label="Şehir" values={v} errors={e} />
          <Text name="country" label="Ülke" maxLength={2} values={v} errors={e} />
        </div>
        <Text
          name="registration_url"
          label="Kayıt bağlantısı"
          hint="boşsa kayıt düğmesi iletişim formuna gider"
          placeholder="https://"
          values={v}
          errors={e}
          className="sm:col-span-2 lg:col-span-4"
        />
      </Section>
      <ImageField imageId={v.image_id} error={e.image} resetKey={state} onBusyChange={setBusy} hint="Pist veya etkinlik fotoğrafı. Önerilen oran 16:9." />
      <Bilingual>
        {(l) => (
          <>
            <Text name={`title_${l}`} label="Başlık" values={v} errors={e} required />
            <Text name={`summary_${l}`} label="Kısa açıklama" multiline rows={2} values={v} errors={e} />
            <Text name={`body_${l}`} label="Detay" hint="program, kurallar, ücretler… paragrafları boş satırla ayırın" multiline rows={8} values={v} errors={e} />
          </>
        )}
      </Bilingual>
      <ResultsEditor key={state.values ? JSON.stringify(state.values.results) : "initial"} initial={v.results} drivers={drivers} error={e.results} />
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

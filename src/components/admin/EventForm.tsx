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
  track_length_m: number | string;
  track_turns: number | string;
  laps: number | string;
  broadcast_tr: string;
  broadcast_en: string;
  stream_url: string;
  reg_open: boolean;
  reg_capacity: number | string;
  reg_price: number | string;
  reg_deadline: string;
  is_active: boolean;
  sessions: SessionDraft[];
  results: ResultDraft[];
};

export type SessionDraft = { kind: string; label_tr: string; label_en: string; starts_at: string; ends_at: string };

const SESSION_KIND_OPTIONS = [
  ["practice", "Antrenman"],
  ["qualifying", "Sıralama"],
  ["sprint", "Sprint"],
  ["warmup", "Isınma"],
  ["race", "Yarış"],
  ["other", "Diğer"],
] as const;

/** "2026-05-03T10:00" + days → "2026-05-05T10:00" (pure string/UTC math, no time-zone drift). */
function shiftLocal(base: string, days: number, hhmm: string) {
  const d = new Date(`${base.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.toISOString().slice(0, 10)}T${hhmm}`;
}

/** A typical three-day race weekend, starting on the event's start day. */
const WEEKEND: [SessionDraft["kind"], string, string, number, string, string][] = [
  ["practice", "1. Antrenman", "Free Practice 1", 0, "10:00", "10:45"],
  ["practice", "2. Antrenman", "Free Practice 2", 0, "14:00", "14:45"],
  ["qualifying", "", "", 1, "11:00", "11:40"],
  ["sprint", "", "", 1, "15:00", "15:30"],
  ["warmup", "", "", 2, "09:30", "09:45"],
  ["race", "", "", 2, "14:00", "15:00"],
];

function SessionsEditor({ initial, error }: { initial: SessionDraft[]; error?: string }) {
  const [rows, setRows] = useState<SessionDraft[]>(initial);
  const update = (i: number, patch: Partial<SessionDraft>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const cell = "w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500";
  // The start field is uncontrolled: read what is typed there right now.
  const eventStart = (el: HTMLElement) => {
    const input = (el as HTMLButtonElement).form?.elements.namedItem("starts_at");
    return (input instanceof HTMLInputElement && input.value) || new Date().toISOString().slice(0, 16);
  };
  return (
    <Section title="Seans programı">
      <input type="hidden" name="sessions" value={JSON.stringify(rows)} />
      <p className="-mt-2 mb-4 text-sm text-slate-500">
        Antrenman, sıralama, sprint ve yarış saatleri (Türkiye saati). Etkinlik sayfasında zaman çizelgesi olarak gösterilir,
        takvime ekleme dosyasına da yazılır. Ad alanını boş bırakırsanız türün adı kullanılır.
      </p>
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="w-36 pb-2 font-medium">Tür</th>
                <th className="pb-2 font-medium">Ad (TR)</th>
                <th className="pb-2 font-medium">Ad (EN)</th>
                <th className="w-48 pb-2 font-medium">Başlangıç</th>
                <th className="w-48 pb-2 font-medium">Bitiş</th>
                <th className="w-10 pb-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="py-1 pr-2">
                    <select aria-label="Tür" value={r.kind} onChange={(e) => update(i, { kind: e.target.value })} className={cell}>
                      {SESSION_KIND_OPTIONS.map(([v, t]) => (
                        <option key={v} value={v}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Ad (TR)" value={r.label_tr} onChange={(e) => update(i, { label_tr: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Ad (EN)" value={r.label_en} onChange={(e) => update(i, { label_en: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Başlangıç" type="datetime-local" value={r.starts_at} onChange={(e) => update(i, { starts_at: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input aria-label="Bitiş" type="datetime-local" value={r.ends_at} onChange={(e) => update(i, { ends_at: e.target.value })} className={cell} />
                  </td>
                  <td className="py-1">
                    <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="px-1.5 text-red-600 hover:text-red-800" aria-label="Seansı sil">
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
          onClick={(ev) => {
            const start = eventStart(ev.currentTarget);
            setRows((rs) => [...rs, { kind: "practice", label_tr: "", label_en: "", starts_at: rs.at(-1)?.ends_at || start, ends_at: "" }]);
          }}
          className="btn-ghost px-3 py-1.5"
        >
          + Seans ekle
        </button>
        {rows.length === 0 && (
          <button
            type="button"
            onClick={(ev) => {
              const day = eventStart(ev.currentTarget);
              setRows(
                WEEKEND.map(([kind, label_tr, label_en, d, from, to]) => ({
                  kind,
                  label_tr,
                  label_en,
                  starts_at: shiftLocal(day, d, from),
                  ends_at: shiftLocal(day, d, to),
                })),
              );
            }}
            className="btn-ghost px-3 py-1.5"
            title="Başlangıç gününden itibaren 3 günlük örnek program"
          >
            Yarış hafta sonu şablonu
          </button>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </Section>
  );
}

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
      </Section>
      <Section title="Online kayıt" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-end sm:col-span-2 lg:col-span-4">
          <Check name="reg_open" label="Bu sitede online kayıt al (ödeme havale/EFT ile)" defaultChecked={v.reg_open} />
        </div>
        <Text name="reg_price" label="Katılım ücreti" hint="TL, boşsa ücretsiz" type="number" min={0} max={10000000} values={v} errors={e} />
        <Text name="reg_capacity" label="Kontenjan" hint="boşsa sınırsız" type="number" min={1} max={10000} values={v} errors={e} />
        <Text name="reg_deadline" label="Son kayıt" hint="boşsa etkinlik başlayana kadar" type="datetime-local" values={v} errors={e} className="sm:col-span-2" />
        <Text
          name="registration_url"
          label="Dış kayıt bağlantısı"
          hint="online kayıt kapalıyken kullanılır; o da boşsa düğme iletişim formuna gider"
          placeholder="https://"
          values={v}
          errors={e}
          className="sm:col-span-2 lg:col-span-4"
        />
      </Section>
      <Section title="Pist bilgisi ve yayın" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Text name="track_length_m" label="Pist uzunluğu" hint="metre" type="number" min={100} max={100000} values={v} errors={e} />
        <Text name="track_turns" label="Viraj sayısı" type="number" min={1} max={200} values={v} errors={e} />
        <Text name="laps" label="Yarış tur sayısı" type="number" min={1} max={2000} values={v} errors={e} />
        <Text name="stream_url" label="Canlı yayın bağlantısı" placeholder="https://" values={v} errors={e} />
        <Text name="broadcast_tr" label="Nereden izlenir (TR)" placeholder="ör. TV kanalı, YouTube kanalı" values={v} errors={e} className="sm:col-span-2" />
        <Text name="broadcast_en" label="Where to watch (EN)" values={v} errors={e} className="sm:col-span-2" />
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
      <SessionsEditor
        key={state.values ? `s${JSON.stringify(state.values.sessions)}` : "sessions"}
        initial={v.sessions}
        error={e.sessions}
      />
      <ResultsEditor key={state.values ? JSON.stringify(state.values.results) : "initial"} initial={v.results} drivers={drivers} error={e.results} />
      <SubmitBar pending={pending} busy={busy} error={e.form} />
    </form>
  );
}

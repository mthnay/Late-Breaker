"use client";

import { useActionState, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { checkTitleAction, savePostAction, type PostEditorState } from "@/app/admin/news-actions";
import { RichText } from "@/components/RichText";
import { POST_CATEGORY_OPTIONS } from "@/lib/admin-options";
import { checkPost, findPlaceholders, readingMinutes, wordCount, type Check } from "@/lib/post-format";
import { slugify } from "@/lib/riders-format";
import { ImageField, Section } from "./fields";

export type PostEditorValues = {
  id?: number | null;
  status: "draft" | "review" | "published";
  slug: string;
  category: string;
  /** datetime-local value, Istanbul time */
  published_at: string;
  image_id: string | null;
  is_featured: boolean;
  video_url: string;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
};

type Lang = "tr" | "en";
type TextKey = "slug" | "category" | "published_at" | "video_url" | `${"title" | "excerpt" | "body"}_${Lang}`;

const STATUS_LABEL = { draft: "Taslak", review: "Onay bekliyor", published: "Yayında" } as const;
const STATUS_STYLE = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  review: "bg-amber-50 text-amber-800 ring-amber-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
} as const;

/** "2026-12-13T10:00" (Istanbul) → ISO, for the checks. */
const isoFromLocal = (v: string) => (v ? new Date(`${v}:00+03:00`).toISOString() : "");

export default function PostEditor({ initial, role, siteUrl, updatedAt }: { initial: PostEditorValues; role: "admin" | "editor"; siteUrl: string; updatedAt: string | null }) {
  const [state, action, pending] = useActionState<PostEditorState, FormData>(savePostAction, {});
  const [v, setV] = useState<PostEditorValues>(initial);
  const [seenState, setSeenState] = useState(state);
  // After a failed save, show what was sent (the server returns it).
  if (state !== seenState) {
    setSeenState(state);
    if (state.values) setV((cur) => ({ ...cur, ...(state.values as Partial<PostEditorValues>) }));
  }
  const e = state.errors ?? {};
  const [busy, setBusy] = useState(false);
  const [fileChosen, setFileChosen] = useState(false);
  const [lang, setLang] = useState<Lang>("tr");
  // The address follows the Turkish title until it is edited by hand, or the post has been published (links may exist).
  const [slugTouched, setSlugTouched] = useState(
    initial.status === "published" || (!!initial.slug && initial.slug.replace(/-\d+$/, "") !== slugify(initial.title_tr).replace(/-\d+$/, "")),
  );
  const [dupTitle, setDupTitle] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [restore, setRestore] = useState<{ at: number; values: PostEditorValues } | null>(null);
  const submitting = useRef(false);

  const isAdmin = role === "admin";
  const locked = !isAdmin && initial.status === "published";
  const storageKey = `lb-post-${initial.id ?? "new"}`;

  const set = (k: TextKey, value: string) => {
    setV((cur) => {
      const next = { ...cur, [k]: value };
      if (k === "title_tr" && !slugTouched) next.slug = slugify(value);
      return next;
    });
    setDirty(true);
  };

  /* Local backup: every change is kept in this browser until it is saved, so a closed tab loses nothing. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { at: number; values: PostEditorValues };
      const newer = !updatedAt || saved.at > new Date(updatedAt).getTime();
      const differs = (["title_tr", "title_en", "excerpt_tr", "excerpt_en", "body_tr", "body_en"] as const).some((k) => saved.values[k] !== initial[k]);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage once after hydration
      if (newer && differs) setRestore(saved);
      else localStorage.removeItem(storageKey);
    } catch {}
  }, [storageKey, updatedAt, initial]);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), values: v }));
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [v, dirty, storageKey]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (ev: BeforeUnloadEvent) => {
      if (!submitting.current) ev.preventDefault();
    };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Same title used before? Asked when a title field loses focus.
  const checkDup = () => {
    if (v.title_tr.trim().length < 5) return;
    checkTitleAction(v.title_tr, v.title_en, initial.id ?? null).then(setDupTitle, () => {});
  };

  const checks = useMemo(
    () => checkPost({ ...v, image_id: v.image_id || (fileChosen ? "new" : null), published_at: isoFromLocal(v.published_at) }, { duplicateTitle: dupTitle }),
    [v, fileChosen, dupTitle],
  );
  const errors = checks.filter((c) => c.level === "error");
  const warns = checks.filter((c) => c.level === "warn");

  return (
    <form
      action={action}
      onSubmit={() => {
        submitting.current = true;
        try {
          localStorage.removeItem(storageKey);
        } catch {}
      }}
      onChange={(ev) => {
        const t = ev.target as unknown as HTMLInputElement;
        if (t.name === "image") setFileChosen(!!t.files?.length);
        if (t.name === "remove_image") setV((cur) => ({ ...cur, image_id: t.checked ? null : initial.image_id }));
      }}
      className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}

      <div className="min-w-0 space-y-6">
        {restore && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
            <span className="flex-1">
              Bu tarayıcıda kaydedilmemiş bir sürüm bulundu ({new Date(restore.at).toLocaleString("tr-TR")}).
            </span>
            <button
              type="button"
              className="btn-ghost px-3 py-1.5"
              onClick={() => {
                setV(restore.values);
                setSlugTouched(true);
                setDirty(true);
                setRestore(null);
              }}
            >
              Geri yükle
            </button>
            <button
              type="button"
              className="px-3 py-1.5 text-amber-800 hover:underline"
              onClick={() => {
                localStorage.removeItem(storageKey);
                setRestore(null);
              }}
            >
              Yok say
            </button>
          </div>
        )}
        {locked && (
          <p className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-700 ring-1 ring-slate-200">
            Bu haber yayında. Yayındaki haberleri yalnızca yöneticiler değiştirebilir; önerinizi aşağıdan not olarak yazabilirsiniz.
          </p>
        )}

        <fieldset disabled={locked} className="space-y-6">
          <Section className="grid gap-5 sm:grid-cols-6">
            <label className="block text-sm font-medium sm:col-span-6">
              <span className="flex items-baseline justify-between gap-3">
                <span>Kısa ad (URL)</span>
                <span className="truncate font-normal text-slate-400">
                  {siteUrl.replace(/^https?:\/\//, "")}/tr/news/<b className="text-slate-600">{v.slug || "…"}</b>
                </span>
              </span>
              <span className="mt-1.5 flex gap-2">
                <input
                  name="slug"
                  value={v.slug}
                  onChange={(ev) => {
                    setSlugTouched(true);
                    set("slug", ev.target.value.toLowerCase());
                  }}
                  aria-invalid={e.slug ? true : undefined}
                  className="field mt-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSlugTouched(false);
                    set("slug", slugify(v.title_tr));
                  }}
                  className="btn-ghost shrink-0 px-3"
                  title="Türkçe başlıktan üret"
                >
                  Başlıktan
                </button>
              </span>
              {e.slug && <span className="mt-1 block text-red-600">{e.slug}</span>}
            </label>
            <label className="block text-sm font-medium sm:col-span-2">
              Kategori
              <select name="category" value={v.category} onChange={(ev) => set("category", ev.target.value)} className="field">
                {POST_CATEGORY_OPTIONS.map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium sm:col-span-2">
              Yayın tarihi <span className="font-normal text-slate-500">(ileri tarih = zamanlanmış)</span>
              <input type="datetime-local" name="published_at" value={v.published_at} onChange={(ev) => set("published_at", ev.target.value)} className="field" />
              {e.published_at && <span className="mt-1 block text-red-600">{e.published_at}</span>}
            </label>
            <div className="flex items-end sm:col-span-2">
              <label className="flex items-center gap-2 pb-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  name="is_featured"
                  checked={v.is_featured}
                  onChange={(ev) => {
                    setV((cur) => ({ ...cur, is_featured: ev.target.checked }));
                    setDirty(true);
                  }}
                  className="size-4 accent-brand-600"
                />
                Manşet (ana sayfada büyük)
              </label>
            </div>
            <label className="block text-sm font-medium sm:col-span-6">
              Video <span className="font-normal text-slate-500">(isteğe bağlı · YouTube veya Vimeo, haberin üstünde oynatılır)</span>
              <input name="video_url" value={v.video_url} onChange={(ev) => set("video_url", ev.target.value)} placeholder="https://www.youtube.com/watch?v=…" className="field" />
              {e.video_url && <span className="mt-1 block text-red-600">{e.video_url}</span>}
            </label>
          </Section>

          <ImageField imageId={initial.image_id} error={e.image} resetKey={state} onBusyChange={setBusy} hint="Kapak fotoğrafı. Önerilen oran 16:9, yatay." />

          <Section>
            <div role="tablist" aria-label="Dil" className="mb-5 flex gap-1 border-b border-slate-200">
              {(["tr", "en"] as const).map((l) => {
                const missing = checks.some((c) => c.level === "error" && c.field?.endsWith(`_${l}`));
                return (
                  <button
                    key={l}
                    type="button"
                    role="tab"
                    aria-selected={lang === l}
                    onClick={() => setLang(l)}
                    className="-mb-px flex items-center gap-2 border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-slate-500 aria-selected:border-brand-600 aria-selected:text-slate-900"
                  >
                    {l === "tr" ? "Türkçe" : "English"}
                    {missing && <span className="size-2 rounded-full bg-red-500" title="Eksik alan var" />}
                  </button>
                );
              })}
            </div>
            {(["tr", "en"] as const).map((l) => (
              <div key={l} hidden={lang !== l} className="space-y-5">
                <Counted label="Başlık" value={v[`title_${l}`]} ideal={[15, 70]} max={140} error={e[`title_${l}`]}>
                  <input
                    name={`title_${l}`}
                    value={v[`title_${l}`]}
                    onChange={(ev) => set(`title_${l}`, ev.target.value)}
                    onBlur={checkDup}
                    className="field text-lg font-semibold"
                  />
                </Counted>
                <Counted label="Özet" hint="kartlarda ve arama sonuçlarında görünür" value={v[`excerpt_${l}`]} ideal={[50, 220]} max={400} error={e[`excerpt_${l}`]}>
                  <textarea name={`excerpt_${l}`} rows={2} value={v[`excerpt_${l}`]} onChange={(ev) => set(`excerpt_${l}`, ev.target.value)} className="field" />
                </Counted>
                <BodyField name={`body_${l}`} value={v[`body_${l}`]} onChange={(text) => set(`body_${l}`, text)} error={e[`body_${l}`]} lang={l} />
              </div>
            ))}
          </Section>
        </fieldset>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-4">
        <Section>
          <div className="flex items-center justify-between gap-3">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${STATUS_STYLE[initial.status]}`}>{STATUS_LABEL[initial.status]}</span>
            {dirty && <span className="text-xs text-amber-700">Kaydedilmemiş değişiklik</span>}
          </div>
          {!locked && (
            <>
              <label className="mt-4 block text-sm font-medium">
                Not <span className="font-normal text-slate-500">(isteğe bağlı, geçmişe yazılır)</span>
                <textarea name="note" rows={2} placeholder={isAdmin ? "ör. Son düzeltmeler yapıldı" : "ör. Fotoğrafı yarın değiştireceğim"} className="field" />
              </label>
              <div className="mt-4 grid gap-2">
                <Actions status={initial.status} isAdmin={isAdmin} blocked={errors.length > 0} pending={pending || busy} />
              </div>
            </>
          )}
          {e.form && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {e.form}
            </p>
          )}
        </Section>

        <Section title="Yayın öncesi kontrol">
          <CheckList errors={errors} warns={warns} oks={checks.filter((c) => c.level === "ok")} onJump={(c) => focusField(c, setLang)} />
        </Section>

        <Section title="Arama ve paylaşım önizlemesi">
          <div className="text-sm">
            <p className="truncate text-xs text-slate-500">
              {siteUrl.replace(/^https?:\/\//, "")} › tr › news › {v.slug || "…"}
            </p>
            <p className="mt-0.5 line-clamp-2 text-lg leading-snug text-[#1a0dab]">{v.title_tr ? `${v.title_tr} | Late Breaker` : "Başlık"}</p>
            <p className="mt-1 line-clamp-2 text-slate-600">{v.excerpt_tr || "Özet burada görünür."}</p>
          </div>
        </Section>
      </aside>
    </form>
  );
}

/* ---------- Pieces ---------- */

function Actions({ status, isAdmin, blocked, pending }: { status: PostEditorValues["status"]; isAdmin: boolean; blocked: boolean; pending: boolean }) {
  const btn = (intent: string, label: string, kind: "primary" | "ghost" | "danger", hint?: string, needsChecks = false) => (
    <button
      key={intent}
      type="submit"
      name="intent"
      value={intent}
      disabled={pending || (needsChecks && blocked)}
      title={needsChecks && blocked ? "Önce kırmızı işaretli sorunları düzeltin" : hint}
      className={
        kind === "primary"
          ? "btn-primary w-full justify-center py-2.5 disabled:opacity-50"
          : kind === "danger"
            ? "btn w-full justify-center border border-red-200 py-2.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
            : "btn-ghost w-full justify-center py-2.5 disabled:opacity-50"
      }
    >
      {pending ? "Kaydediliyor…" : label}
    </button>
  );
  if (isAdmin) {
    if (status === "published") return [btn("save", "Değişiklikleri yayınla", "primary", undefined, true), btn("withdraw", "Yayından kaldır (taslağa al)", "danger")];
    return [btn("publish", status === "review" ? "Onayla ve yayınla" : "Yayınla", "primary", undefined, true), btn("save", "Taslağı kaydet", "ghost")];
  }
  if (status === "review") return [btn("save", "Kaydet (onayda kalır)", "primary"), btn("withdraw", "Onaydan geri çek", "ghost")];
  return [btn("submit", "Onaya gönder", "primary", "Yönetici onaylayınca yayına girer", true), btn("save", "Taslağı kaydet", "ghost")];
}

function CheckList({ errors, warns, oks, onJump }: { errors: Check[]; warns: Check[]; oks: Check[]; onJump: (c: Check) => void }) {
  const row = (c: Check, icon: ReactNode, cls: string) => (
    <li key={c.id}>
      <button type="button" onClick={() => onJump(c)} disabled={!c.field} className={`flex w-full gap-2 rounded-lg px-2 py-1.5 text-left text-sm enabled:hover:bg-slate-50 ${cls}`}>
        <span className="mt-0.5 shrink-0" aria-hidden>
          {icon}
        </span>
        <span>{c.text}</span>
      </button>
    </li>
  );
  return (
    <>
      <p className="mb-2 text-sm text-slate-600">
        {errors.length ? (
          <b className="text-red-600">{errors.length} engel</b>
        ) : (
          <b className="text-emerald-700">Yayına hazır</b>
        )}
        {warns.length > 0 && <> · {warns.length} öneri</>} · {oks.length} tamam
      </p>
      <ul className="-mx-2 space-y-0.5">
        {errors.map((c) => row(c, "⛔", "text-red-700"))}
        {warns.map((c) => row(c, "⚠️", "text-amber-800"))}
      </ul>
      {oks.length > 0 && (
        <details className="mt-2 text-sm text-slate-500">
          <summary className="cursor-pointer">Geçen kontroller</summary>
          <ul className="mt-1 space-y-0.5">
            {oks.map((c) => (
              <li key={c.id}>✓ {c.text}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function focusField(c: Check, setLang: (l: Lang) => void) {
  if (!c.field) return;
  if (c.field.endsWith("_en")) setLang("en");
  if (c.field.endsWith("_tr")) setLang("tr");
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[name="${c.field}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
    // Jump to the first unfilled placeholder in the text.
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      const hole = findPlaceholders(el.value)[0];
      if (c.id.startsWith("placeholders") && hole) {
        const at = el.value.indexOf(hole);
        el.setSelectionRange(at, at + hole.length);
      }
    }
  });
}

function Counted({ label, hint, value, ideal, max, error, children }: { label: string; hint?: string; value: string; ideal: [number, number]; max: number; error?: string; children: ReactNode }) {
  const n = value.trim().length;
  const tone = n > max ? "text-red-600" : n && (n < ideal[0] || n > ideal[1]) ? "text-amber-700" : "text-slate-400";
  return (
    <label className="block text-sm font-medium">
      <span className="flex justify-between gap-3">
        <span>
          {label} {hint && <span className="font-normal text-slate-500">({hint})</span>}
        </span>
        <span className={`font-normal tabular-nums ${tone}`}>
          {n}/{ideal[1]}
        </span>
      </span>
      {children}
      {error && <span className="mt-1 block text-red-600">{error}</span>}
    </label>
  );
}

const TOOLS: { label: string; title: string; run: (sel: string) => { text: string; block?: boolean } }[] = [
  { label: "H", title: "Ara başlık (## )", run: (s) => ({ text: `## ${s || "Ara başlık"}`, block: true }) },
  { label: "B", title: "Kalın (**metin**)", run: (s) => ({ text: `**${s || "kalın metin"}**` }) },
  { label: "•", title: "Madde listesi", run: (s) => ({ text: (s || "madde").split("\n").map((l) => `- ${l}`).join("\n"), block: true }) },
  { label: "1.", title: "Numaralı liste", run: (s) => ({ text: (s || "madde").split("\n").map((l, i) => `${i + 1}. ${l}`).join("\n"), block: true }) },
  { label: "❝", title: "Alıntı (> )", run: (s) => ({ text: (s || "Alıntı").split("\n").map((l) => `> ${l}`).join("\n"), block: true }) },
  { label: "🔗", title: "Bağlantı [metin](https://…)", run: (s) => ({ text: `[${s || "bağlantı metni"}](https://)` }) },
];

function BodyField({ name, value, onChange, error, lang }: { name: string; value: string; onChange: (v: string) => void; error?: string; lang: Lang }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const words = wordCount(value);
  const holes = findPlaceholders(value);

  const apply = (tool: (typeof TOOLS)[number]) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const out = tool.run(value.slice(a, b));
    // Block formats go on their own paragraph.
    const before = value.slice(0, a);
    const pre = out.block && before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const next = before + pre + out.text + value.slice(b);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = a + pre.length + out.text.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const selectHole = (hole: string) => {
    setPreview(false);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const at = el.value.indexOf(hole);
      el.focus();
      el.setSelectionRange(at, at + hole.length);
    });
  };

  return (
    <div className="text-sm font-medium">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>Haber metni</span>
        <span className="font-normal text-slate-500 tabular-nums">
          {words} kelime · ~{readingMinutes(words)} dk okuma
        </span>
      </div>
      <div className="mt-1.5 overflow-hidden rounded-lg ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-brand-100">
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
          {TOOLS.map((t) => (
            <button
              key={t.label}
              type="button"
              title={t.title}
              aria-label={t.title}
              disabled={preview}
              onClick={() => apply(t)}
              className="grid h-8 min-w-8 place-items-center rounded-md px-2 font-semibold text-slate-700 hover:bg-white hover:shadow-sm disabled:opacity-40"
            >
              {t.label}
            </button>
          ))}
          <span className="ml-auto flex rounded-md bg-white p-0.5 ring-1 ring-slate-200">
            {[false, true].map((p) => (
              <button
                key={String(p)}
                type="button"
                aria-pressed={preview === p}
                onClick={() => setPreview(p)}
                className="rounded px-3 py-1 text-xs font-semibold text-slate-500 aria-pressed:bg-slate-900 aria-pressed:text-white"
              >
                {p ? "Önizle" : "Yaz"}
              </button>
            ))}
          </span>
        </div>
        <textarea
          ref={ref}
          name={name}
          value={value}
          onChange={(ev) => onChange(ev.target.value)}
          rows={18}
          hidden={preview}
          lang={lang}
          aria-invalid={error ? true : undefined}
          className="block w-full resize-y border-0 bg-white px-4 py-3 font-mono text-[13.5px] leading-6 font-normal text-slate-900 outline-none"
          placeholder={"Paragrafları boş satırla ayırın.\n\n## Ara başlık\n- madde\n> alıntı\n**kalın** [bağlantı](https://…)"}
        />
        {preview && (
          <div className="site force-dark max-h-[36rem] overflow-y-auto bg-carbon-950 px-6 py-6 font-normal" data-theme="dark">
            {value.trim() ? <RichText text={value} className="!text-base !leading-7" /> : <p className="text-white/50">Henüz metin yok.</p>}
          </div>
        )}
      </div>
      {holes.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 font-normal">
          <span className="text-xs text-amber-800">Doldurulacak alanlar:</span>
          {holes.map((h) => (
            <button key={h} type="button" onClick={() => selectHole(h)} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900 hover:bg-amber-200">
              {h}
            </button>
          ))}
        </div>
      )}
      {error && <span className="mt-1 block text-red-600">{error}</span>}
    </div>
  );
}

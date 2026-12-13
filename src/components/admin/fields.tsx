"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";

/** Small building blocks shared by the admin forms. */

export type FieldErrors = Partial<Record<string, string>>;

export function Section({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-6 ring-1 ring-slate-200 ${className}`}>
      {title && <h2 className="mb-4 font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block text-sm font-medium ${className}`}>
      {label} {hint && <span className="font-normal text-slate-500">({hint})</span>}
      {children}
      {error && <span className="mt-1 block text-red-600">{error}</span>}
    </label>
  );
}

/** Text input wired to an error map: `<Text name="slug" label="…" values={v} errors={e} />`. */
export function Text({
  name,
  label,
  hint,
  values,
  errors,
  className,
  multiline,
  rows = 3,
  ...rest
}: {
  name: string;
  label: string;
  hint?: string;
  values: Record<string, unknown>;
  errors: FieldErrors;
  className?: string;
  multiline?: boolean;
  rows?: number;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "defaultValue">) {
  const value = values[name];
  const common = {
    name,
    defaultValue: value === null || value === undefined ? "" : String(value),
    "aria-invalid": errors[name] ? true : undefined,
  };
  return (
    <Field label={label} hint={hint} error={errors[name]} className={className}>
      {multiline ? (
        <textarea {...common} rows={rows} required={rest.required} placeholder={rest.placeholder} className="field" />
      ) : (
        <input {...common} {...rest} className={`field ${rest.type === "number" ? "tabular-nums" : ""}`} />
      )}
    </Field>
  );
}

export function Select({
  name,
  label,
  options,
  values,
  errors,
  className,
}: {
  name: string;
  label: string;
  options: readonly (readonly [string, string])[];
  values: Record<string, unknown>;
  errors: FieldErrors;
  className?: string;
}) {
  return (
    <Field label={label} error={errors[name]} className={className}>
      <select name={name} defaultValue={String(values[name] ?? "")} className="field">
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input name={name} type="checkbox" defaultChecked={defaultChecked} className="size-4 accent-brand-600" />
      {label}
    </label>
  );
}

/** Two side-by-side cards for the Turkish and English versions of the same fields. */
export function Bilingual({ children }: { children: (lang: "tr" | "en") => ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {(["tr", "en"] as const).map((l) => (
        <Section key={l} title={l === "tr" ? "Türkçe" : "English"}>
          <div className="space-y-4">{children(l)}</div>
        </Section>
      ))}
    </div>
  );
}

export function SubmitBar({ pending, busy, error }: { pending: boolean; busy?: boolean; error?: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending || busy} className="btn-primary px-6 py-3">
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </>
  );
}

const MAX_SIDE = 1600;

/**
 * Whether a file is a moving image (GIF, animated WebP or PNG). A canvas would keep only its first
 * frame, so these are uploaded as they are; the server makes smaller animated copies.
 */
async function isAnimatedFile(file: File): Promise<boolean> {
  if (file.type === "image/gif") return true;
  if (file.type !== "image/webp" && file.type !== "image/png") return false;
  const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...head.subarray(from, to));
  if (file.type === "image/webp") return ascii(12, 16) === "VP8X" && (head[20] & 0x02) !== 0;
  const text = new TextDecoder("latin1").decode(head);
  const actl = text.indexOf("acTL");
  const idat = text.indexOf("IDAT");
  return actl !== -1 && (idat === -1 || actl < idat);
}

/** Shrinks large photos in the browser (max 1600px, WebP) so uploads stay small and pages stay fast. */
export async function resizeImage(file: File, maxSide = MAX_SIDE, quality = 0.85): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (await isAnimatedFile(file).catch(() => false)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 600_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

/**
 * Image upload with preview, client-side resizing and a "remove" checkbox.
 * `resetKey` should change after every submit (pass the action state): React clears file inputs then,
 * so the preview of the now-unsent file is dropped too.
 */
export function ImageField({
  name = "image",
  title = "Görsel",
  imageId,
  error,
  hint = "JPG, PNG veya WebP. Büyük görseller otomatik küçültülür.",
  aspect = "aspect-[16/10]",
  contain = false,
  resetKey,
  onBusyChange,
  animated = false,
}: {
  name?: string;
  title?: string;
  imageId: string | null;
  error?: string;
  hint?: string;
  aspect?: string;
  contain?: boolean;
  resetKey: unknown;
  onBusyChange?: (busy: boolean) => void;
  /** Also take GIFs (animated WebP / PNG are taken everywhere and keep their animation). */
  animated?: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [seenKey, setSeenKey] = useState(resetKey);
  if (resetKey !== seenKey) {
    setSeenKey(resetKey);
    setPreview(null);
  }

  async function onChange(ev: ChangeEvent<HTMLInputElement>) {
    const input = ev.currentTarget;
    const file = input.files?.[0];
    if (!file) return setPreview(null);
    setProcessing(true);
    onBusyChange?.(true);
    const resized = await resizeImage(file);
    const dt = new DataTransfer();
    dt.items.add(resized);
    input.files = dt.files;
    setPreview(URL.createObjectURL(resized));
    setProcessing(false);
    onBusyChange?.(false);
  }

  const current = preview ?? (imageId ? `/media/${imageId}` : null);

  return (
    <Section title={title}>
      <div className="flex flex-wrap items-start gap-6">
        <div
          className={`grid w-64 place-items-center overflow-hidden rounded-xl text-sm text-slate-400 ring-1 ring-slate-200 ${aspect} ${contain ? "bg-slate-800 p-4" : "bg-slate-100"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview / blob URL */}
          {current ? <img src={current} alt="" className={`size-full ${contain ? "object-contain" : "object-cover"}`} /> : "Görsel yok"}
        </div>
        <div className="space-y-3 text-sm">
          <input
            name={name}
            type="file"
            accept={animated ? "image/jpeg,image/png,image/webp,image/gif" : "image/jpeg,image/png,image/webp"}
            onChange={onChange}
            className="block text-sm"
          />
          <p className="max-w-sm text-slate-500">{hint}</p>
          {processing && <p className="text-slate-500">Görsel hazırlanıyor…</p>}
          {imageId && !preview && (
            <label className="flex items-center gap-2">
              <input name={`remove_${name}`} type="checkbox" className="size-4 accent-brand-600" />
              Mevcut görseli kaldır
            </label>
          )}
          {error && <p className="text-red-600">{error}</p>}
        </div>
      </div>
    </Section>
  );
}

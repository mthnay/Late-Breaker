import "server-only";
import { deleteMedia, saveImage } from "./media";

/** Helpers shared by the admin Server Actions. */

export const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
export const checked = (fd: FormData, key: string) => fd.get(key) === "on";
export const int = (fd: FormData, key: string, fallback = 0) => {
  const n = Number(fd.get(key));
  return Number.isFinite(n) && String(fd.get(key) ?? "").trim() !== "" ? Math.trunc(n) : fallback;
};

export const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+$/;
export const isUniqueViolation = (err: unknown) => (err as { code?: string })?.code === "23505";

type Errors = Record<string, string | undefined>;

/** Adds an error for each key whose value is not between min and max characters. */
export function checkLength(errors: Errors, values: Record<string, unknown>, keys: string[], min: number, max: number) {
  for (const k of keys) {
    const v = String(values[k] ?? "");
    if (v.length < min || v.length > max) {
      errors[k] = min > 0 ? `${min}–${max} karakter olmalı.` : `En fazla ${max} karakter.`;
    }
  }
}

/**
 * Handles the image input `field` (plus its "remove_<field>" checkbox).
 * Returns the media id to store, or an error message. Call commitImage after a successful save,
 * or discardImage if saving failed.
 */
export async function takeImage(fd: FormData, field: string, current: string | null): Promise<{ id: string | null } | { error: string }> {
  const file = fd.get(field);
  if (file instanceof File && file.size > 0) {
    const saved = await saveImage(file);
    return "error" in saved ? { error: saved.error } : { id: saved.id };
  }
  if (fd.get(`remove_${field}`) === "on") return { id: null };
  return { id: current };
}

/** After a successful save: removes the old image if it was replaced or removed. */
export async function commitImage(previous: string | null, next: string | null) {
  if (previous && previous !== next) await deleteMedia(previous);
}

/** After a failed save: removes a newly uploaded image that is now unused. */
export async function discardImage(previous: string | null, next: string | null) {
  if (next && next !== previous) await deleteMedia(next);
}

export async function deleteAllMedia(ids: string[]) {
  await Promise.all(ids.map((id) => deleteMedia(id)));
}

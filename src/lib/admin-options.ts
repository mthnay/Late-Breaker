/** Turkish labels for the admin forms and lists (shared by server and client components). */

export const POST_CATEGORY_OPTIONS = [
  ["race", "Yarış"],
  ["team", "Takım"],
  ["academy", "Akademi"],
  ["general", "Genel"],
] as const;

export const DISCIPLINE_OPTIONS = [
  ["moto", "Motosiklet"],
  ["auto", "Otomobil"],
] as const;

export const EVENT_KIND_OPTIONS = [
  ["race", "Yarış"],
  ["trackday", "Pist günü"],
  ["training", "Eğitim"],
  ["other", "Diğer"],
] as const;

export const EVENT_DISCIPLINE_OPTIONS = [
  ["moto", "Motosiklet"],
  ["auto", "Otomobil"],
  ["both", "Motosiklet + Otomobil"],
] as const;

export const SPONSOR_TIER_OPTIONS = [
  ["title", "İsim sponsoru"],
  ["gold", "Ana sponsor"],
  ["partner", "Destekçi / partner"],
] as const;

export const label = (options: readonly (readonly [string, string])[], value: string) =>
  options.find(([v]) => v === value)?.[1] ?? value;

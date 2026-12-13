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

export const AD_PLACEMENT_OPTIONS = [
  ["home", "Ana sayfa — son haberlerin altı"],
  ["article", "Haber yazısı — metnin sonu"],
  ["news_list", "Haberler sayfası — listenin altı"],
  ["world", "F1 · MotoGP sayfası — sonuçlarla başlıklar arası"],
] as const;

export const AD_LANG_OPTIONS = [
  ["all", "Her iki dilde"],
  ["tr", "Yalnızca Türkçe sayfalarda"],
  ["en", "Yalnızca İngilizce sayfalarda"],
] as const;

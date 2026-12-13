import type { Locale } from "@/i18n/config";

/** Member input rules without server dependencies (shared by the actions and the unit tests). */

export const MEMBER_PASSWORD_MIN = 10;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normEmail = (v: unknown) => String(v ?? "").trim().toLowerCase();
export const validEmail = (email: string) => EMAIL_RE.test(email) && email.length <= 254;

/** Codes are keys of dict.account.errors. */
export type PasswordProblem = "short" | "long" | "email" | "simple";
export function memberPasswordProblem(password: string, email: string): PasswordProblem | null {
  if (password.length < MEMBER_PASSWORD_MIN) return "short";
  if (password.length > 200) return "long";
  const local = email.split("@")[0].toLowerCase();
  if (local.length >= 4 && password.toLowerCase().includes(local)) return "email";
  if (new Set(password).size < 5) return "simple";
  return null;
}

/** A path on this site (a page or the panel) to return to after signing in; anything else falls back to the account page. */
export function safeNext(next: unknown, lang: Locale) {
  const v = String(next ?? "");
  return /^\/(tr|en|admin)(\/[\w\-/]*)?(\?[\w=&%-]*)?$/.test(v) && !v.startsWith("//") ? v : `/${lang}/account`;
}

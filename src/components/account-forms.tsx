"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import {
  deleteAccountAction,
  emailAction,
  forgotAction,
  loginAction,
  marketingAction,
  passwordAction,
  profileAction,
  resendVerifyAction,
  resetAction,
  signupAction,
  verifyAction,
  type AccountState,
  type VerifyState,
} from "@/app/account-actions";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/tr";
import { CheckIcon } from "./icons";

type T = Dictionary["account"];
type MarketingKey = keyof T["mkt"];
const MARKETING_KEYS: MarketingKey[] = ["newsletter", "race_alerts", "partners"];

const labelCls = "block text-xs font-semibold tracking-[0.18em] text-white/55 uppercase";

function errorText(t: T, code: string | undefined) {
  if (!code) return "";
  if (code === "invalid-link") return t.resetInvalid;
  return (t.errors as Record<string, string>)[code] ?? t.errors.error;
}

function Field({
  label,
  hint,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  required,
  invalid,
}: {
  label: string;
  hint?: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  required?: boolean;
  invalid?: boolean;
}) {
  return (
    <label className={labelCls}>
      {label}
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required={required}
        aria-invalid={invalid || undefined}
        className="field-dark"
      />
      {hint && <span className="mt-1.5 block text-xs font-normal tracking-normal text-white/40 normal-case">{hint}</span>}
    </label>
  );
}

function Message({ state, t, okText }: { state: AccountState; t: T; okText?: string }) {
  const text = state.error ? errorText(t, state.error) : state.ok ? okText : "";
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`min-h-5 text-sm font-semibold ${state.error ? "text-brand-400" : "flex items-center gap-2 text-emerald-400"}`}
    >
      {!state.error && text ? <CheckIcon className="size-4" /> : null}
      {text}
    </p>
  );
}

function Submit({ pending, children, tone = "race" }: { pending: boolean; children: ReactNode; tone?: "race" | "line" | "danger" }) {
  const cls =
    tone === "danger"
      ? "inline-flex items-center justify-center bg-brand-700 px-6 py-3 font-display text-sm font-bold tracking-wider text-white uppercase italic transition hover:bg-brand-600"
      : tone === "line"
        ? "btn-line px-6 py-3 text-sm"
        : "btn-race px-7 py-3.5";
  return (
    <button type="submit" disabled={pending} className={`${cls} disabled:opacity-60`}>
      {pending ? "…" : children}
    </button>
  );
}

function MarketingBoxes({ t, initial }: { t: T; initial?: Record<MarketingKey, boolean> }) {
  return (
    <div className="grid gap-2">
      {MARKETING_KEYS.map((k) => (
        <label key={k} className="flex cursor-pointer items-start gap-3 bg-white/[0.03] p-4 ring-1 ring-white/[0.07] transition hover:bg-white/[0.06]">
          <input type="checkbox" name={`mkt_${k}`} defaultChecked={initial?.[k]} className="mt-0.5 size-4 shrink-0 accent-brand-600" />
          <span>
            <span className="block font-semibold text-white">{t.mkt[k].title}</span>
            <span className="mt-0.5 block text-sm text-white/55">{t.mkt[k].text}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

/* ---------- Sign up / sign in ---------- */

export function SignupForm({ lang, t }: { lang: Locale; t: T }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(signupAction, {});
  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="absolute -left-[9999px] size-px opacity-0" aria-hidden />
      <Field label={t.email} name="email" type="email" autoComplete="email" defaultValue={state.email} required invalid={state.error === "invalid" || state.error === "exists"} />
      <Field label={t.password} hint={t.passwordHint} name="password" type="password" autoComplete="new-password" required invalid={["short", "long", "email", "simple"].includes(state.error ?? "")} />
      <Field label={t.displayName} hint={t.displayNameHint} name="display_name" autoComplete="nickname" />
      <fieldset className="grid gap-3">
        <legend className={labelCls}>{t.marketingTitle}</legend>
        <p className="-mt-1 text-sm text-white/45">{t.marketingText}</p>
        <MarketingBoxes t={t} />
      </fieldset>
      <label className="flex items-start gap-3 text-sm leading-6 text-white/65">
        <input type="checkbox" name="terms" required className="mt-1 size-4 shrink-0 accent-brand-600" />
        <span>
          {t.terms}{" "}
          <Link href={`/${lang}/privacy`} target="_blank" className="underline underline-offset-2 hover:text-white">
            {t.termsLink}
          </Link>{" "}
          {t.termsAfter}
        </span>
      </label>
      <Message state={state} t={t} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Submit pending={pending}>{t.submitSignup}</Submit>
        <p className="text-sm text-white/55">
          {t.haveAccount}{" "}
          <Link href={`/${lang}/account/login`} className="font-semibold text-white underline-offset-4 hover:underline">
            {t.signIn}
          </Link>
        </p>
      </div>
    </form>
  );
}

export function LoginForm({ lang, t, next }: { lang: Locale; t: T; next: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(loginAction, {});
  // Accounts with two-step sign-in: after the password, the code from the authenticator app.
  if (state.ticket) {
    return (
      <form action={action} className="grid gap-6" noValidate>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="ticket" value={state.ticket} />
        <div>
          <p className="font-display text-2xl font-bold text-white uppercase italic">{t.codeTitle}</p>
          <p className="mt-2 text-sm text-white/55">{t.codeText}</p>
        </div>
        <label className={labelCls}>
          {t.codeLabel}
          <input name="code" autoComplete="one-time-code" inputMode="text" autoFocus required aria-invalid={!!state.error || undefined} className="field-dark font-mono tracking-[0.3em]" />
        </label>
        <Message state={state} t={t} />
        <div>
          <Submit pending={pending}>{t.codeButton}</Submit>
        </div>
      </form>
    );
  }
  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="next" value={next} />
      <Field label={t.email} name="email" type="email" autoComplete="email" defaultValue={state.email} required invalid={!!state.error} />
      <div>
        <Field label={t.password} name="password" type="password" autoComplete="current-password" required invalid={!!state.error} />
        <Link href={`/${lang}/account/forgot`} className="mt-2 inline-block text-sm text-white/55 underline-offset-4 hover:text-white hover:underline">
          {t.forgotLink}
        </Link>
      </div>
      <Message state={state} t={t} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Submit pending={pending}>{t.submitLogin}</Submit>
        <p className="text-sm text-white/55">
          {t.noAccount}{" "}
          <Link href={`/${lang}/account/signup`} className="font-semibold text-white underline-offset-4 hover:underline">
            {t.signUp}
          </Link>
        </p>
      </div>
    </form>
  );
}

export function ForgotForm({ lang, t }: { lang: Locale; t: T }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(forgotAction, {});
  if (state.ok) return <Done text={t.forgotSent} />;
  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <Field label={t.email} name="email" type="email" autoComplete="email" defaultValue={state.email} required invalid={!!state.error} />
      <Message state={state} t={t} />
      <div>
        <Submit pending={pending}>{t.forgotButton}</Submit>
      </div>
    </form>
  );
}

export function ResetForm({ lang, t, token }: { lang: Locale; t: T; token: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(resetAction, {});
  if (state.error === "invalid-link") return <p role="alert" className="text-lg text-white/60">{t.resetInvalid}</p>;
  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
      <Field label={t.newPassword} hint={t.passwordHint} name="password" type="password" autoComplete="new-password" required invalid={!!state.error} />
      <Message state={state} t={t} />
      <div>
        <Submit pending={pending}>{t.resetButton}</Submit>
      </div>
    </form>
  );
}

export function VerifyForm({ lang, t, token }: { lang: Locale; t: T; token: string }) {
  const [state, action, pending] = useActionState<VerifyState, FormData>(verifyAction, {});
  if (state.result === "ok")
    return (
      <div className="grid gap-6">
        <Done text={t.verifyOk} />
        <div>
          <Link href={`/${lang}/account`} className="btn-race px-7 py-3.5">
            {t.nav}
          </Link>
        </div>
      </div>
    );
  if (state.result || !token) return <p role="alert" className="text-lg text-white/60">{state.result === "taken" ? t.verifyTaken : t.verifyInvalid}</p>;
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <Submit pending={pending}>{t.verifyButton}</Submit>
    </form>
  );
}

function Done({ text }: { text: string }) {
  return (
    <p role="status" className="pop-in flex items-start gap-3 text-lg text-white">
      <span className="grid size-8 shrink-0 place-items-center bg-brand-600">
        <CheckIcon className="size-4" />
      </span>
      {text}
    </p>
  );
}

/* ---------- Account pages ---------- */

export function ResendVerifyForm({ lang, t }: { lang: Locale; t: T }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(resendVerifyAction, {});
  if (state.ok) return <span className="text-sm font-semibold text-emerald-400">{t.resent}</span>;
  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <button type="submit" disabled={pending} className="text-sm font-semibold text-white underline underline-offset-4 disabled:opacity-60">
        {state.error ? errorText(t, state.error) : t.resend}
      </button>
    </form>
  );
}

export function ProfileForm({
  t,
  initial,
  teams,
  drivers,
}: {
  t: T;
  initial: { displayName: string; favoriteTeam: string; favoriteDriver: string; locale: Locale };
  teams: string[];
  drivers: string[];
}) {
  const [state, action, pending] = useActionState<AccountState, FormData>(profileAction, {});
  const select = "field-dark appearance-none";
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label={t.displayName} hint={t.displayNameHint} name="display_name" autoComplete="nickname" defaultValue={initial.displayName} invalid={state.error === "name"} />
      </div>
      <label className={labelCls}>
        {t.favoriteTeam}
        <select name="favorite_team" defaultValue={initial.favoriteTeam} className={select}>
          <option value="">{t.noneOption}</option>
          {teams.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className={labelCls}>
        {t.favoriteDriver}
        <select name="favorite_driver" defaultValue={initial.favoriteDriver} className={select}>
          <option value="">{t.noneOption}</option>
          {[...new Set([initial.favoriteDriver, ...drivers].filter(Boolean))].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className={labelCls}>
        {t.language}
        <select name="locale" defaultValue={initial.locale} className={select}>
          <option value="tr">Türkçe</option>
          <option value="en">English</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Submit pending={pending}>{t.save}</Submit>
        <Message state={state} t={t} okText={t.saved} />
      </div>
    </form>
  );
}

export function EmailForm({ t, pending: pendingEmail }: { t: T; pending: string | null }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(emailAction, {});
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2">
      {pendingEmail && !state.ok && <p className="text-sm text-amber-300 sm:col-span-2">{t.pendingEmail.replace("{e}", pendingEmail)}</p>}
      <Field label={t.newEmail} name="email" type="email" autoComplete="email" defaultValue={state.email} required invalid={["invalid", "same", "taken"].includes(state.error ?? "")} />
      <Field label={t.currentPassword} name="password" type="password" autoComplete="current-password" required invalid={state.error === "wrongPassword"} />
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Submit pending={pending} tone="line">
          {t.emailButton}
        </Submit>
        <Message state={state} t={t} okText={t.emailSent} />
      </div>
    </form>
  );
}

export function PasswordForm({ t }: { t: T }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(passwordAction, {});
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2">
      <Field label={t.currentPassword} name="current" type="password" autoComplete="current-password" required invalid={state.error === "wrongPassword"} />
      <Field label={t.newPassword} hint={t.passwordHint} name="password" type="password" autoComplete="new-password" required invalid={["short", "long", "email", "simple"].includes(state.error ?? "")} />
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Submit pending={pending} tone="line">
          {t.passwordButton}
        </Submit>
        <Message state={state} t={t} okText={t.passwordSaved} />
      </div>
    </form>
  );
}

export function MarketingForm({ t, initial }: { t: T; initial: Record<MarketingKey, boolean> }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(marketingAction, {});
  return (
    <form action={action} className="grid gap-5">
      <MarketingBoxes t={t} initial={initial} />
      <div className="flex flex-wrap items-center gap-4">
        <Submit pending={pending}>{t.save}</Submit>
        <Message state={state} t={t} okText={t.marketingSaved} />
      </div>
    </form>
  );
}

export function DeleteAccountForm({ lang, t }: { lang: Locale; t: T }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
      <input type="hidden" name="lang" value={lang} />
      <Field label={t.deleteConfirm} name="password" type="password" autoComplete="current-password" required invalid={!!state.error} />
      <Submit pending={pending} tone="danger">
        {t.deleteButton}
      </Submit>
      <div className="sm:col-span-2">
        <Message state={state} t={t} />
      </div>
    </form>
  );
}

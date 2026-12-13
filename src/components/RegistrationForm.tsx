"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type RegisterField, type RegisterState } from "@/app/registration-actions";
import type { Dictionary } from "@/i18n/get-dictionary";

const LEVELS = ["beginner", "intermediate", "advanced", "racer"] as const;

export default function RegistrationForm({ lang, eventId, waitlist, t, privacyLabel }: { lang: string; eventId: number; waitlist: boolean; t: Dictionary["register"]; privacyLabel: string }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerAction, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};

  if (state.status === "duplicate") {
    return (
      <div role="status" className="pop-in relative overflow-hidden bg-carbon-800 p-8 ring-1 ring-white/10">
        <div className="checker absolute inset-x-0 top-0 h-2 text-white/15" aria-hidden />
        <p className="text-lg font-semibold">✉ {t.duplicate}</p>
      </div>
    );
  }

  const label = "text-xs font-semibold tracking-[0.18em] text-white/55 uppercase";
  const err = (f: RegisterField, msg: string) =>
    e[f] ? (
      <p id={`reg-${f}-error`} className="mt-1.5 text-sm tracking-normal text-brand-400 normal-case">
        {msg}
      </p>
    ) : null;
  const a11y = (f: RegisterField) => ({ "aria-invalid": e[f] ? true : undefined, "aria-describedby": e[f] ? `reg-${f}-error` : undefined });
  const status = state.status ? t.errors[state.status] : "";

  return (
    <form action={action} noValidate className="grid gap-6 sm:grid-cols-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="event_id" value={eventId} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="absolute -left-[9999px] size-px opacity-0" aria-hidden />

      <label className={label}>
        {t.name} *
        <input name="name" autoComplete="name" defaultValue={v.name} className="field-dark" {...a11y("name")} />
        {err("name", t.errors.name)}
      </label>
      <label className={label}>
        {t.email} *
        <input name="email" type="email" autoComplete="email" defaultValue={v.email} className="field-dark" {...a11y("email")} />
        {err("email", t.errors.email)}
      </label>
      <label className={label}>
        {t.phone} *
        <input name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} className="field-dark" {...a11y("phone")} />
        {err("phone", t.errors.phone)}
      </label>
      <label className={label}>
        {t.experience}
        <select name="experience" defaultValue={v.experience ?? "beginner"} className="field-dark [&>*]:bg-carbon-800">
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {t.levels[l]}
            </option>
          ))}
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        {t.vehicle}
        <input name="vehicle" maxLength={160} placeholder={t.vehiclePh} defaultValue={v.vehicle} className="field-dark" />
        <span className="mt-1.5 block text-xs tracking-normal text-white/40 normal-case">{t.vehicleHint}</span>
      </label>

      <fieldset className="grid gap-6 sm:col-span-2 sm:grid-cols-2">
        <legend className="mb-4 font-display text-lg font-bold tracking-wide uppercase italic">{t.emergency} *</legend>
        <label className={label}>
          {t.emergencyName}
          <input name="emergency_name" defaultValue={v.emergency_name} className="field-dark" {...a11y("emergency")} />
        </label>
        <label className={label}>
          {t.emergencyPhone}
          <input name="emergency_phone" type="tel" defaultValue={v.emergency_phone} className="field-dark" {...a11y("emergency")} />
        </label>
        <div className="sm:col-span-2 -mt-4">{err("emergency", t.errors.emergency)}</div>
      </fieldset>

      <label className={`${label} sm:col-span-2`}>
        {t.notes}
        <textarea name="notes" rows={3} maxLength={1000} placeholder={t.notesPh} defaultValue={v.notes} className="field-dark resize-y" />
      </label>

      <div className="space-y-3 sm:col-span-2">
        <label className="flex items-start gap-3 text-sm leading-6 text-white/65">
          <input type="checkbox" name="consent" className="mt-1 size-4 shrink-0 accent-brand-600" {...a11y("consent")} />
          <span>
            {t.consent}{" "}
            <Link href={`/${lang}/privacy`} className="underline underline-offset-2 hover:text-white">
              {privacyLabel}
            </Link>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm leading-6 text-white/65">
          <input type="checkbox" name="rules" className="mt-1 size-4 shrink-0 accent-brand-600" {...a11y("consent")} />
          <span>{t.rules}</span>
        </label>
        {err("consent", t.errors.consent)}
      </div>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-race disabled:opacity-60">
          {pending ? t.sending : waitlist ? t.ctaWaitlist : t.submit}
        </button>
        <p role="alert" className="text-sm font-semibold text-brand-400">
          {status}
        </p>
      </div>
    </form>
  );
}

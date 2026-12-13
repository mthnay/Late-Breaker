"use client";

import Link from "next/link";
import { Fragment, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/tr";
import { FIXED_TOPICS, parseContact, type ContactErrors, type ContactField } from "@/lib/contact";
import { FlagIcon } from "./icons";

type Props = {
  lang: Locale;
  t: Dictionary["contact"];
  services: { slug: string; title: string }[];
  /** Preselected topic and message, e.g. from an event's "register" button. */
  defaultTopic?: string;
  defaultMessage?: string;
};

type Status = "idle" | "sending" | "success" | "error" | "rateLimited";

export default function ContactForm({ lang, t, services, defaultTopic = "", defaultMessage = "" }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<ContactErrors>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = Object.fromEntries(new FormData(form)) as Record<string, unknown>;
    raw.consent = raw.consent === "on";
    raw.locale = lang;

    const { errors: clientErrors } = parseContact(raw);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      const first = Object.keys(clientErrors)[0];
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(raw),
      });
      if (res.status === 429) return setStatus("rateLimited");
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        if (Array.isArray(body?.fields)) {
          setErrors(Object.fromEntries(body.fields.map((f: ContactField) => [f, true])));
        }
        return setStatus("error");
      }
      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  const err = (field: ContactField) =>
    errors[field] ? (
      <p id={`${field}-error`} className="mt-1.5 text-sm tracking-normal text-brand-400 normal-case">
        {t.errors[field]}
      </p>
    ) : null;
  const a11y = (field: ContactField) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  if (status === "success") {
    return (
      <div role="status" className="pop-in relative self-start overflow-hidden bg-carbon-800 p-10 ring-1 ring-white/10">
        <div className="checker absolute inset-x-0 top-0 h-3 text-white/15" aria-hidden />
        <FlagIcon className="size-14 text-brand-500" />
        <p className="mt-4 text-xl font-semibold">{t.form.success}</p>
      </div>
    );
  }

  const label = "text-xs font-semibold tracking-[0.18em] text-white/55 uppercase";

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-6 sm:grid-cols-2">
      <label className={label}>
        {t.form.name} *
        <input name="name" autoComplete="name" className="field-dark" {...a11y("name")} />
        {err("name")}
      </label>
      <label className={label}>
        {t.form.email} *
        <input name="email" type="email" autoComplete="email" className="field-dark" {...a11y("email")} />
        {err("email")}
      </label>
      <label className={label}>
        {t.form.phone}
        <input name="phone" type="tel" autoComplete="tel" className="field-dark" {...a11y("phone")} />
        {err("phone")}
      </label>
      <label className={label}>
        {t.form.company}
        <input name="company" autoComplete="organization" className="field-dark" />
      </label>
      <label className={label}>
        {t.form.service} *
        <select name="service" defaultValue={defaultTopic} className="field-dark [&>*]:bg-carbon-800" {...a11y("service")}>
          <option value="" disabled>
            {t.form.servicePlaceholder}
          </option>
          {services.length > 0 && (
            <optgroup label={t.form.programsGroup}>
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label={t.form.otherGroup}>
            {FIXED_TOPICS.map((k) => (
              <option key={k} value={k}>
                {t.form.topics[k]}
              </option>
            ))}
          </optgroup>
        </select>
        {err("service")}
      </label>
      <label className={label}>
        {t.form.details}
        <input name="details" maxLength={300} placeholder={t.form.detailsPlaceholder} className="field-dark" />
      </label>
      <label className={`${label} sm:col-span-2`}>
        {t.form.message} *
        <textarea name="message" rows={6} defaultValue={defaultMessage} className="field-dark resize-y" {...a11y("message")} />
        {err("message")}
      </label>

      {/* Honeypot: hidden from people, tempting for bots */}
      <div aria-hidden className="absolute -left-[9999px]">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-sm text-white/70">
          <input name="consent" type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand-600" {...a11y("consent")} />
          <span>
            {t.form.consent.split("{link}").map((part, i) =>
              i === 0 ? (
                part
              ) : (
                <Fragment key={i}>
                  <Link href={`/${lang}/privacy`} target="_blank" className="font-semibold text-white underline underline-offset-2 hover:text-brand-400">
                    {t.form.consentLink}
                  </Link>
                  {part}
                </Fragment>
              ),
            )}
          </span>
        </label>
        {err("consent")}
      </div>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn-race px-10" disabled={status === "sending"}>
          {status === "sending" ? t.form.sending : t.form.submit}
        </button>
        {(status === "error" || status === "rateLimited") && (
          <p role="alert" className="text-sm text-brand-400">
            {status === "rateLimited" ? t.form.rateLimited : t.form.error}
          </p>
        )}
      </div>
    </form>
  );
}

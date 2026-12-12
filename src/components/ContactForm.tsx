"use client";

import Link from "next/link";
import { Fragment, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/tr";
import { parseContact, type ContactErrors, type ContactField } from "@/lib/contact";

type Props = {
  lang: Locale;
  t: Dictionary["contact"];
  services: { slug: string; title: string }[];
};

type Status = "idle" | "sending" | "success" | "error" | "rateLimited";

export default function ContactForm({ lang, t, services }: Props) {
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
      <p id={`${field}-error`} className="mt-1.5 text-sm text-red-600">
        {t.errors[field]}
      </p>
    ) : null;
  const a11y = (field: ContactField) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  if (status === "success") {
    return (
      <div role="status" className="self-start rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-900">
        <p className="text-lg font-semibold">✓ {t.form.success}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
      <label className="text-sm font-medium">
        {t.form.name} *
        <input name="name" autoComplete="name" className="field" {...a11y("name")} />
        {err("name")}
      </label>
      <label className="text-sm font-medium">
        {t.form.email} *
        <input name="email" type="email" autoComplete="email" className="field" {...a11y("email")} />
        {err("email")}
      </label>
      <label className="text-sm font-medium">
        {t.form.company}
        <input name="company" autoComplete="organization" className="field" />
      </label>
      <label className="text-sm font-medium">
        {t.form.service} *
        <select name="service" defaultValue="" className="field" {...a11y("service")}>
          <option value="" disabled>
            {t.form.servicePlaceholder}
          </option>
          {services.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.title}
            </option>
          ))}
          <option value="other">{t.form.other}</option>
        </select>
        {err("service")}
      </label>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">{t.form.budget}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {t.form.budgets.map((b, i) => (
            <label key={b} className="cursor-pointer">
              <input type="radio" name="budget" value={b} defaultChecked={i === 0} className="peer sr-only" />
              <span className="inline-block rounded-full border border-slate-300 px-3.5 py-1.5 text-sm transition peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400">
                {b}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="text-sm font-medium sm:col-span-2">
        {t.form.message} *
        <textarea name="message" rows={6} className="field resize-y" {...a11y("message")} />
        {err("message")}
      </label>

      {/* Honeypot: hidden from people, tempting for bots */}
      <div aria-hidden className="absolute -left-[9999px]">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input name="consent" type="checkbox" className="mt-0.5 size-4 accent-brand-600" {...a11y("consent")} />
          <span>
            {t.form.consent.split("{link}").map((part, i) =>
              i === 0 ? (
                part
              ) : (
                <Fragment key={i}>
                  <Link href={`/${lang}/privacy`} target="_blank" className="font-medium text-brand-600 underline underline-offset-2">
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
        <button type="submit" className="btn-primary px-6 py-3" disabled={status === "sending"}>
          {status === "sending" ? t.form.sending : t.form.submit}
        </button>
        {(status === "error" || status === "rateLimited") && (
          <p role="alert" className="text-sm text-red-600">
            {status === "rateLimited" ? t.form.rateLimited : t.form.error}
          </p>
        )}
      </div>
    </form>
  );
}

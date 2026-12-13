"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribeAction, type NewsletterState } from "@/app/newsletter-actions";
import type { Dictionary } from "@/i18n/get-dictionary";
import { CheckIcon } from "./icons";

export default function NewsletterForm({ lang, t }: { lang: string; t: Dictionary["newsletter"] }) {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeAction, {});
  const message =
    state.status === "ok"
      ? t.ok
      : state.status === "invalid"
        ? t.invalid
        : state.status === "consent"
          ? t.consentError
          : state.status === "limited"
            ? t.limited
            : state.status === "error"
              ? t.error
              : "";

  if (state.status === "ok") {
    return (
      <p role="status" className="pop-in flex items-center gap-3 font-display text-xl font-bold text-white uppercase italic">
        <span className="grid size-9 place-items-center bg-brand-600 text-snow">
          <CheckIcon className="size-5" />
        </span>
        {t.ok}
      </p>
    );
  }

  return (
    <form action={action} className="w-full" noValidate>
      <input type="hidden" name="locale" value={lang} />
      {/* Honeypot for bots; hidden from people and screen readers */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="absolute -left-[9999px] size-px opacity-0" aria-hidden />
      <div className="flex">
        <label htmlFor="nl-email" className="sr-only">
          {t.placeholder}
        </label>
        <input
          id="nl-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email}
          placeholder={t.placeholder}
          aria-invalid={state.status === "invalid" || undefined}
          aria-describedby="nl-msg"
          className="min-w-0 flex-1 bg-white/[0.06] px-4 py-3.5 text-white ring-1 ring-white/15 outline-none placeholder:text-white/35 focus:ring-brand-500"
        />
        <button type="submit" disabled={pending} className="btn-race shrink-0 px-6 disabled:opacity-60">
          {pending ? "…" : t.button}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2.5 text-xs leading-5 text-white/55">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-brand-600" />
        <span>
          {t.consent}{" "}
          <Link href={`/${lang}/privacy`} className="underline underline-offset-2 hover:text-white">
            {t.privacy}
          </Link>
        </span>
      </label>
      <p id="nl-msg" role="alert" className="mt-2 min-h-5 text-xs font-semibold text-brand-400">
        {message}
      </p>
    </form>
  );
}

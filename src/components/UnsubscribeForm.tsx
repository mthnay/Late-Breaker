"use client";

import { useActionState } from "react";
import { unsubscribeAction, type UnsubscribeState } from "@/app/newsletter-actions";
import type { Dictionary } from "@/i18n/get-dictionary";

export default function UnsubscribeForm({ token, t }: { token: string; t: Dictionary["newsletter"] }) {
  const [state, action, pending] = useActionState<UnsubscribeState, FormData>(unsubscribeAction, {});
  if (state.done) return <p role="status" className="display text-3xl">✓ {t.unsubDone}</p>;
  if (state.missing || !token) return <p role="alert" className="text-lg text-white/60">{t.unsubMissing}</p>;
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <button type="submit" disabled={pending} className="btn-race disabled:opacity-60">
        {t.unsubButton}
      </button>
    </form>
  );
}

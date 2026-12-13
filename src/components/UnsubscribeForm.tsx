"use client";

import { useActionState } from "react";
import { unsubscribeAction, type UnsubscribeState } from "@/app/newsletter-actions";
import type { Dictionary } from "@/i18n/get-dictionary";
import { CheckIcon } from "./icons";

export default function UnsubscribeForm({ token, t }: { token: string; t: Dictionary["newsletter"] }) {
  const [state, action, pending] = useActionState<UnsubscribeState, FormData>(unsubscribeAction, {});
  if (state.done) return <p role="status" className="pop-in display flex items-center gap-3 text-3xl"><CheckIcon className="size-[0.9em] text-brand-500" /> {t.unsubDone}</p>;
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

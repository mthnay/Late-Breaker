"use client";

import { useActionState } from "react";
import { confirmAction, type ConfirmState } from "@/app/newsletter-actions";
import type { Dictionary } from "@/i18n/get-dictionary";
import { CheckIcon } from "./icons";

export default function ConfirmSubscriptionForm({ token, t }: { token: string; t: Dictionary["newsletter"] }) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(confirmAction, {});
  if (state.result === "confirmed") return <p role="status" className="pop-in display flex items-center gap-3 text-3xl"><CheckIcon className="size-[0.9em] text-brand-500" /> {t.confirmed}</p>;
  if (state.result === "already") return <p role="status" className="text-lg text-white/70">{t.alreadyConfirmed}</p>;
  if (state.result === "invalid" || !token) return <p role="alert" className="text-lg text-white/60">{t.confirmInvalid}</p>;
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <button type="submit" disabled={pending} className="btn-race disabled:opacity-60">
        {t.confirmButton}
      </button>
    </form>
  );
}

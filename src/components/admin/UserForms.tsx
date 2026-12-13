"use client";

import { useActionState } from "react";
import { makeAdminAction, type UsersState } from "@/app/admin/account-actions";

/** Gives the admin role to an account that already exists on the site. */
export function MakeAdminForm() {
  const [state, action, pending] = useActionState<UsersState, FormData>(makeAdminAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="text-sm font-medium">
        Hesabın e-posta adresi
        <input name="email" type="email" required autoComplete="off" className="field w-80" />
      </label>
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        {pending ? "…" : "Admin yap"}
      </button>
      {state.ok && <p className="w-full text-sm text-emerald-700">{state.ok}</p>}
      {state.error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}

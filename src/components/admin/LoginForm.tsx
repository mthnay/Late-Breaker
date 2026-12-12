"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/admin/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">
        Kullanıcı adı
        <input name="username" defaultValue={state.username} autoComplete="username" required className="field" />
      </label>
      <label className="block text-sm font-medium">
        Şifre
        <input name="password" type="password" autoFocus={!!state.error} autoComplete="current-password" required className="field" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
    </form>
  );
}

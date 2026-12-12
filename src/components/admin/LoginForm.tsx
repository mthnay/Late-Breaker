"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/admin/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});

  if (state.ticket) {
    return (
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="ticket" value={state.ticket} />
        <p className="text-sm text-slate-600">
          <strong className="text-slate-900">{state.username}</strong> için iki adımlı doğrulama açık. Doğrulama uygulamanızdaki 6 haneli kodu girin.
        </p>
        <label className="block text-sm font-medium">
          Doğrulama kodu
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={20}
            placeholder="123456"
            className="field text-center font-mono text-lg tracking-[0.3em]"
          />
        </label>
        <p className="text-xs text-slate-500">Telefonunuz yanınızda değilse kurtarma kodlarınızdan birini (ör. abcde-fghjk) yazabilirsiniz.</p>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full py-3">
          {pending ? "Doğrulanıyor…" : "Doğrula"}
        </button>
        <button type="button" onClick={() => location.assign("/admin/login")} className="block w-full text-center text-sm text-slate-500 hover:text-slate-800">
          ← Başka hesapla giriş
        </button>
      </form>
    );
  }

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

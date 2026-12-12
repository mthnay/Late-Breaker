"use client";

import { useActionState, useState } from "react";
import {
  changePasswordAction,
  confirmTotpAction,
  disableTotpAction,
  finishTotpSetupAction,
  regenerateCodesAction,
  type AccountState,
} from "@/app/admin/account-actions";

function Message({ state }: { state: AccountState }) {
  if (state.error) return <p role="alert" className="text-sm text-red-600">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-emerald-700">{state.ok}</p>;
  return null;
}

/** Recovery codes are shown once, right after they are created. */
export function RecoveryCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const text = codes.join("\n");
  return (
    <div className="mt-4 rounded-xl bg-amber-50 p-5 ring-1 ring-amber-200">
      <p className="text-sm font-semibold text-amber-900">Kurtarma kodlarınız: şimdi kaydedin, bir daha gösterilmeyecek.</p>
      <p className="mt-1 text-sm text-amber-800">
        Telefonunuzu kaybederseniz bu kodlardan biriyle giriş yapabilirsiniz. Her kod bir kez kullanılır. Bir parola yöneticisinde ya da çıktısını güvenli bir yerde saklayın.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-4">
        {codes.map((c) => (
          <li key={c} className="rounded-md bg-white px-3 py-2 text-center ring-1 ring-amber-200">{c}</li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }}
        >
          {copied ? "Kopyalandı ✓" : "Kopyala"}
        </button>
        <a className="btn-ghost" download="late-breaker-kurtarma-kodlari.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text + "\n")}`}>
          .txt indir
        </a>
      </div>
    </div>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="mt-4 grid max-w-md gap-4">
      <label className="block text-sm font-medium">
        Mevcut şifre
        <input name="current" type="password" autoComplete="current-password" required className="field" />
      </label>
      <label className="block text-sm font-medium">
        Yeni şifre
        <input name="next" type="password" autoComplete="new-password" minLength={10} required className="field" />
        <span className="mt-1 block text-xs font-normal text-slate-500">En az 10 karakter. Uzun bir cümle iyi bir şifredir.</span>
      </label>
      <label className="block text-sm font-medium">
        Yeni şifre (tekrar)
        <input name="confirm" type="password" autoComplete="new-password" minLength={10} required className="field" />
      </label>
      <Message state={state} />
      <div>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Kaydediliyor…" : "Şifreyi değiştir"}
        </button>
      </div>
    </form>
  );
}

export function ConfirmTotpForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(confirmTotpAction, {});
  if (state.codes) {
    return (
      <>
        <Message state={state} />
        <RecoveryCodes codes={state.codes} />
        <form action={finishTotpSetupAction}>
          <button type="submit" className="btn-primary mt-4">
            Kodları kaydettim
          </button>
        </form>
      </>
    );
  }
  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="block text-sm font-medium">
        Uygulamadaki 6 haneli kod
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="123456" className="field w-40 font-mono tracking-[0.3em]" />
      </label>
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Doğrulanıyor…" : "Doğrula ve aç"}
      </button>
      <div className="basis-full">
        <Message state={state} />
      </div>
    </form>
  );
}

export function PasswordConfirmForm({ kind }: { kind: "disable" | "codes" }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(kind === "disable" ? disableTotpAction : regenerateCodesAction, {});
  return (
    <div>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block text-sm font-medium">
          Şifreniz
          <input name="password" type="password" autoComplete="current-password" required className="field w-56" />
        </label>
        <button type="submit" disabled={pending} className={kind === "disable" ? "btn border border-red-200 text-red-700 hover:bg-red-50" : "btn-ghost"}>
          {kind === "disable" ? "İki adımlı doğrulamayı kapat" : "Yeni kurtarma kodları oluştur"}
        </button>
      </form>
      <div className="mt-2">
        <Message state={state} />
      </div>
      {state.codes && <RecoveryCodes codes={state.codes} />}
    </div>
  );
}

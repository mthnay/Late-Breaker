"use client";

import { useActionState, useState } from "react";
import { createUserAction, resetUserPasswordAction, type UsersState } from "@/app/admin/account-actions";

/** A generated password is shown once, for the admin to pass on in person or over a secure channel. */
function TempPassword({ username, value }: { username: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
      <p className="text-amber-900">
        <strong>{username}</strong> için geçici şifre (bir daha gösterilmeyecek):
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code className="rounded-md bg-white px-3 py-1.5 font-mono text-base ring-1 ring-amber-200 select-all">{value}</code>
        <button
          type="button"
          className="btn-ghost py-1.5"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(true);
          }}
        >
          {copied ? "Kopyalandı ✓" : "Kopyala"}
        </button>
      </div>
      <p className="mt-2 text-amber-800">Kişiye güvenli bir yoldan iletin; ilk girişte Hesabım sayfasından kendi şifresini belirlesin.</p>
    </div>
  );
}

export function CreateUserForm() {
  const [state, action, pending] = useActionState<UsersState, FormData>(createUserAction, {});
  return (
    <div>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className="block text-sm font-medium">
          Kullanıcı adı
          <input name="username" required pattern="[a-z0-9._\-]{3,50}" autoComplete="off" placeholder="ornek.kisi" className="field w-56" />
        </label>
        <label className="block text-sm font-medium">
          Rol
          <select name="role" defaultValue="editor" className="field w-40">
            <option value="editor">Editör</option>
            <option value="admin">Yönetici</option>
          </select>
        </label>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Ekleniyor…" : "Kullanıcı ekle"}
        </button>
      </form>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-600">{state.error}</p>}
      {state.password && <TempPassword {...state.password} />}
    </div>
  );
}

export function ResetPasswordButton({ id, username }: { id: number; username: string }) {
  const [state, action, pending] = useActionState<UsersState>(resetUserPasswordAction.bind(null, id, username), {});
  return (
    <div>
      <form
        action={action}
        onSubmit={(e) => {
          if (!confirm(`"${username}" için yeni geçici şifre oluşturulsun mu? Mevcut şifresi ve açık oturumları geçersiz olur.`)) e.preventDefault();
        }}
      >
        <button type="submit" disabled={pending} className="text-sm text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline">
          Şifre sıfırla
        </button>
      </form>
      {state.error && <p className="mt-1 text-sm text-red-600">{state.error}</p>}
      {state.password && <TempPassword {...state.password} />}
    </div>
  );
}

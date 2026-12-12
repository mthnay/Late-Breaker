"use client";

import { useActionState } from "react";
import { sendTestEmailAction, type TestEmailState } from "@/app/admin/settings-actions";

export default function TestEmailButton() {
  const [state, action, pending] = useActionState<TestEmailState>(sendTestEmailAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="btn-ghost bg-white">
        {pending ? "Gönderiliyor…" : "Test e-postası gönder"}
      </button>
      {state.message && (
        <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}

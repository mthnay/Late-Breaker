"use client";

import { useActionState } from "react";
import { refreshLiveAction, type RefreshLiveState } from "@/app/admin/settings-actions";

export default function RefreshLiveButton() {
  const [state, action, pending] = useActionState<RefreshLiveState>(refreshLiveAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="btn-ghost bg-white">
        {pending ? "Yenileniyor…" : "Canlı verileri şimdi yenile"}
      </button>
      {state.message && (
        <p role="status" className="text-sm text-emerald-700">
          {state.message}
        </p>
      )}
    </form>
  );
}

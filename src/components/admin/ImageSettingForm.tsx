"use client";

import { useActionState, useState } from "react";
import { saveImageSettingAction, type ImageSettingState } from "@/app/admin/settings-actions";
import type { ImageSettingKey } from "@/lib/settings";
import { ImageField } from "./fields";

/** Upload / replace / remove one photo setting (hero photo, pit lane bike or car). */
export default function ImageSettingForm({
  slot,
  imageId,
  title,
  hint,
  aspect,
  contain,
}: {
  slot: ImageSettingKey;
  imageId: string | null;
  title: string;
  hint: string;
  aspect?: string;
  contain?: boolean;
}) {
  const [state, action, pending] = useActionState<ImageSettingState, FormData>(saveImageSettingAction, { imageId });
  const [busy, setBusy] = useState(false);
  const current = state.imageId === undefined ? imageId : state.imageId;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="slot" value={slot} />
      <ImageField
        name={slot}
        title={title}
        imageId={current}
        error={state.error}
        resetKey={state}
        onBusyChange={setBusy}
        aspect={aspect}
        contain={contain}
        hint={hint}
      />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending || busy} className="btn-primary px-6 py-3">
          {pending ? "Kaydediliyor…" : "Görseli kaydet"}
        </button>
        {state.saved && <p className="text-sm text-emerald-700">Kaydedildi.</p>}
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { saveHeroImageAction, type HeroImageState } from "@/app/admin/settings-actions";
import { ImageField } from "./fields";

/** Upload / replace / remove the home page hero photo. */
export default function HeroImageForm({ imageId }: { imageId: string | null }) {
  const [state, action, pending] = useActionState<HeroImageState, FormData>(saveHeroImageAction, { imageId });
  const [busy, setBusy] = useState(false);
  const current = state.imageId === undefined ? imageId : state.imageId;
  return (
    <form action={action} className="space-y-4">
      <ImageField
        name="hero"
        title="Ana sayfa arka plan fotoğrafı"
        imageId={current}
        error={state.error}
        resetKey={state}
        onBusyChange={setBusy}
        aspect="aspect-video"
        hint="Yatay, yüksek çözünürlüklü bir yarış/pist fotoğrafı. Sitede karartılarak metnin arkasında gösterilir. Boşsa grafik desen kullanılır."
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

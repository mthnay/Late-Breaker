"use client";

import { useActionState } from "react";
import type { ContentFormState } from "@/app/admin/content-actions";
import { saveF1CircuitNoteAction } from "@/app/admin/f1-actions";
import { Bilingual, Section, SubmitBar, Text } from "./fields";

export type F1CircuitFormValues = { circuit_id: string; intro_tr: string; intro_en: string; hotspots: string };

export default function F1CircuitForm({ initial }: { initial: F1CircuitFormValues }) {
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveF1CircuitNoteAction, {});
  const v = (state.values ?? initial) as F1CircuitFormValues;
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="circuit_id" value={initial.circuit_id} />
      <Bilingual>{(l) => <Text name={`intro_${l}`} label="Pist hakkında" hint="paragrafları boş satırla ayırın" multiline rows={6} values={v} errors={e} />}</Bilingual>
      <Section title="Kritik noktalar">
        <Text
          name="hotspots"
          label="Zor virajlar, sollama ve kaza noktaları"
          hint="her satıra bir nokta: Ad | turdaki konum % (0–100, yukarıdaki haritaya bakın) | Türkçe açıklama | İngilizce açıklama"
          placeholder={"Viraj 8 | 38 | Dört apeksli uzun sol viraj; lastikleri en çok yoran yer. | Long four-apex left-hander; the hardest corner on tyres."}
          multiline
          rows={8}
          values={v}
          errors={e}
        />
      </Section>
      <SubmitBar pending={pending} busy={false} error={e.form} />
    </form>
  );
}

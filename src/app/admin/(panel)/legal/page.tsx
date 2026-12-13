import type { Metadata } from "next";
import { Section } from "@/components/admin/fields";
import { LegalForm } from "@/components/admin/SiteContentForms";
import { requireAdmin } from "@/lib/auth";
import { listLegalDocs } from "@/lib/legal";

export const metadata: Metadata = { title: "Yasal metinler" };

const LABEL = { privacy: "KVKK aydınlatma metni (/privacy)", cookies: "Çerez politikası (/cookies)" } as const;

export default async function AdminLegalPage() {
  await requireAdmin("admin");
  const docs = await listLegalDocs();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Yasal metinler</h1>
      <div className="mt-2 max-w-3xl space-y-2 text-sm text-slate-500">
        <p>
          Metinlerde <code>{"{company}"}</code>, <code>{"{address}"}</code> ve <code>{"{email}"}</code> yazdığınız yerlere Ayarlar&apos;daki şirket unvanı, adres ve e-posta
          gelir. <code>[[ … ]]</code> içine aldığınız bölüm, içindeki bilgi Ayarlar&apos;da boşsa gösterilmez.
        </p>
        <p>
          <code>## Başlık</code> ile yeni bölüm başlar, <code>- </code> ile başlayan satırlar madde olur; paragrafları boş satırla ayırın. Değişiklikleri yayına
          almadan önce bir hukukçuya kontrol ettirmenizi öneririz.
        </p>
      </div>
      <div className="mt-8 space-y-12">
        {docs.length === 0 && <Section>Yasal metin bulunamadı. Veritabanı güncellemesini (npm run db:migrate) çalıştırın.</Section>}
        {docs.map((d) => (
          <section key={d.kind}>
            <h2 className="mb-4 text-lg font-semibold">{LABEL[d.kind]}</h2>
            <LegalForm initial={d} />
          </section>
        ))}
      </div>
    </>
  );
}

import type { Metadata } from "next";
import RefreshLiveButton from "@/components/admin/RefreshLiveButton";
import HeroImageForm from "@/components/admin/HeroImageForm";
import SettingsForm from "@/components/admin/SettingsForm";
import TestEmailButton from "@/components/admin/TestEmailButton";
import { requireAdmin } from "@/lib/auth";
import { smtpConfigured } from "@/lib/mailer";
import { getSettingsFresh } from "@/lib/settings";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function SettingsPage() {
  await requireAdmin("admin");
  const settings = await getSettingsFresh();
  const smtp = smtpConfigured();

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Site ayarları</h1>
      <p className="mt-2 mb-6 text-sm text-slate-500">
        İletişim bilgileri, sosyal medya bağlantıları ve bildirim adresi. Boş bırakılan alanlar sitede gösterilmez.
      </p>
      <SettingsForm initial={settings} />

      <div className="mt-6">
        <HeroImageForm imageId={settings.hero_image || null} />
      </div>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="font-semibold">E-posta bildirimleri</h2>
        {smtp ? (
          <p className="mt-2 text-sm text-slate-600">
            SMTP ayarlı. Yeni talepler &quot;bildirim e-postası&quot; alanındaki adrese gönderilir.
          </p>
        ) : (
          <p className="mt-2 text-sm text-amber-700">
            SMTP ayarlı değil, bu yüzden bildirim gönderilmiyor. Sunucuda <code>SMTP_HOST</code>, <code>SMTP_PORT</code>,{" "}
            <code>SMTP_USER</code>, <code>SMTP_PASS</code> ve <code>SMTP_FROM</code> ortam değişkenlerini tanımlayın.
          </p>
        )}
        <div className="mt-4">
          <TestEmailButton />
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="font-semibold">Canlı veriler (F1 · MotoGP)</h2>
        <p className="mt-2 text-sm text-slate-600">
          Takvim, puan durumu ve haber başlıkları dış kaynaklardan alınır ve en fazla 15 dakika önbellekte tutulur. Hemen güncellemek için
          önbelleği temizleyin.
        </p>
        <div className="mt-4">
          <RefreshLiveButton />
        </div>
      </section>
    </>
  );
}

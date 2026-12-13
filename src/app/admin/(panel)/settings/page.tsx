import type { Metadata } from "next";
import RefreshLiveButton from "@/components/admin/RefreshLiveButton";
import ImageSettingForm from "@/components/admin/ImageSettingForm";
import SettingsForm from "@/components/admin/SettingsForm";
import TestEmailButton from "@/components/admin/TestEmailButton";
import { requireAdmin } from "@/lib/auth";
import { MOTO_ENABLED } from "@/lib/features";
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
        <ImageSettingForm
          slot="hero_image"
          imageId={settings.hero_image || null}
          title="Ana sayfa arka plan fotoğrafı"
          aspect="aspect-video"
          hint="Yatay, yüksek çözünürlüklü bir yarış/pist fotoğrafı. Sitede karartılarak metnin arkasında gösterilir. Boşsa grafik desen kullanılır."
        />
      </div>

      <section className="mt-6 space-y-6">
        <div>
          <h2 className="font-semibold">Ana sayfa sahnesi: {MOTO_ENABLED ? "motosiklet ve otomobil" : "otomobil"}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Ana sayfada kaydırdıkça ekrandan geçen araç için fotoğraf. Otomobil fotoğrafı yüklemezseniz takımın aracı (tekerlekleri
            dönen hazır fotoğraf) kullanılır. En iyi sonuç için: <strong>arka planı şeffaf</strong> (PNG veya WebP),{" "}
            <strong>yandan çekilmiş</strong>, <strong>önü sağa bakan</strong> ve kenarlarına yakın kırpılmış bir görsel. Yalnızca
            kullanma hakkınız olan (kendi çektiğiniz, lisanslı ya da izinli) fotoğrafları yükleyin.
          </p>
        </div>
        {MOTO_ENABLED && (
          <ImageSettingForm
            slot="pit_moto_image"
            imageId={settings.pit_moto_image || null}
            title="Motosiklet fotoğrafı"
            aspect="aspect-[5/3]"
            contain
            hint="Şeffaf arka planlı PNG/WebP, önü sağa bakan yan görünüm. Çıkışta hafifçe şaha kalkar."
          />
        )}
        <ImageSettingForm
          slot="pit_car_image"
          imageId={settings.pit_car_image || null}
          title="Otomobil fotoğrafı"
          aspect="aspect-[8/3]"
          contain
          hint="Şeffaf arka planlı PNG/WebP, önü sağa bakan yan görünüm."
        />
      </section>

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

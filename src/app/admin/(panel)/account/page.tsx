import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { PasswordConfirmForm, ConfirmTotpForm } from "@/components/admin/AccountForms";
import { startTotpAction } from "@/app/admin/account-actions";
import { getAccount, pendingTotpSecret } from "@/lib/admin-users";
import { requireAdmin, ROLE_LABELS } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { otpauthUri } from "@/lib/totp";

export const metadata: Metadata = { title: "Hesabım" };

const card = "rounded-2xl bg-white p-6 ring-1 ring-slate-200";

export default async function AccountPage({ searchParams }: PageProps<"/admin/account">) {
  const me = await requireAdmin();
  const [account, pending, sp] = await Promise.all([getAccount(me.id), pendingTotpSecret(me.id), searchParams]);
  if (!account) return null;
  const qr = pending ? await QRCode.toString(otpauthUri(pending, account.username, "Late Breaker"), { type: "svg", margin: 1, width: 192 }) : null;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Hesabım</h1>
      <p className="mt-2 text-sm text-slate-500">
        <strong className="text-slate-700">{account.username}</strong> · {ROLE_LABELS.admin}
        {account.last_login_at && <> · son giriş {formatDate(account.last_login_at)}</>}
      </p>

      {sp.recovery === "1" && (
        <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Kurtarma koduyla giriş yaptınız; o kod artık geçersiz. {account.recovery_left} kod kaldı. Telefonunuzu kaybettiyseniz iki adımlı doğrulamayı kapatıp yeni telefonla yeniden açın.
        </p>
      )}

      <section className={`${card} mt-6`}>
        <h2 className="font-semibold">Şifre ve profil</h2>
        <p className="mt-1 text-sm text-slate-500">
          Panel ve site için tek hesabınız var. Şifrenizi, e-posta adresinizi ve profilinizi sitedeki hesap sayfanızdan değiştirirsiniz; şifre değişince diğer
          cihazlardaki oturumlar kapanır.
        </p>
        <Link href="/tr/account/settings" className="btn-ghost mt-4 inline-block">
          Hesap ayarlarını aç
        </Link>
      </section>

      <section className={`${card} mt-6`}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-semibold">İki adımlı doğrulama</h2>
          {account.two_factor ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Açık</span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Kapalı</span>
          )}
        </div>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Girişte şifreye ek olarak telefonunuzdaki doğrulama uygulamasının (Google Authenticator, Microsoft Authenticator, 1Password, Authy…) ürettiği kod istenir. Şifreniz ele geçse bile panele girilemez.
        </p>

        {account.two_factor ? (
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Kurtarma kodları</h3>
              <p className="mt-1 text-sm text-slate-500">{account.recovery_left} kullanılmamış kod var.{account.recovery_left <= 2 && " Yenilerini oluşturmanızı öneririz."}</p>
              <PasswordConfirmForm kind="codes" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Kapat</h3>
              <p className="mt-1 text-sm text-slate-500">Telefon değiştiriyorsanız kapatıp yeni telefonla yeniden açın.</p>
              <PasswordConfirmForm kind="disable" />
            </div>
          </div>
        ) : pending && qr ? (
          <div className="mt-5 grid items-start gap-6 md:grid-cols-[auto_1fr]">
            <div className="rounded-xl bg-white p-2 ring-1 ring-slate-200" dangerouslySetInnerHTML={{ __html: qr }} aria-label="Doğrulama uygulaması için QR kod" role="img" />
            <div>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
                <li>Doğrulama uygulamasında “hesap ekle” deyip QR kodu okutun.</li>
                <li>
                  Okutamıyorsanız bu anahtarı elle girin:
                  <code className="mt-1 block w-fit rounded-md bg-slate-100 px-2 py-1 font-mono text-xs tracking-wider select-all">{pending.match(/.{1,4}/g)?.join(" ")}</code>
                </li>
                <li>Uygulamanın gösterdiği 6 haneli kodu aşağıya yazın.</li>
              </ol>
              <ConfirmTotpForm />
            </div>
          </div>
        ) : (
          <form action={startTotpAction} className="mt-5">
            <button type="submit" className="btn-primary">
              İki adımlı doğrulamayı aç
            </button>
          </form>
        )}
      </section>
    </>
  );
}

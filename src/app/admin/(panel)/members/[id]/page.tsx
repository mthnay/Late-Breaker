import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  deleteMemberAction,
  resendMemberVerifyAction,
  signOutMemberAction,
  verifyMemberAction,
  withdrawConsentAction,
} from "@/app/admin/member-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { BackLink } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { smtpConfigured } from "@/lib/mailer";
import { consentHistory, getMemberById, MARKETING } from "@/lib/members";

export const metadata: Metadata = { title: "Üye" };

const KIND: Record<string, string> = { terms: "Aydınlatma metni", newsletter: "Bülten", race_alerts: "Yarış hatırlatmaları", partners: "Sponsor fırsatları" };
const SOURCE: Record<string, string> = { signup: "kayıt formu", settings: "üyenin ayarları", unsubscribe: "bültendeki çıkış bağlantısı", admin: "yönetim paneli" };
const DONE: Record<string, string> = {
  verified: "Adres doğrulandı olarak işaretlendi.",
  resent: "Doğrulama bağlantısı gönderildi.",
  mailfail: "E-posta gönderilemedi (SMTP ayarlı değil ya da gönderim başarısız).",
  signedout: "Üyenin tüm oturumları kapatıldı.",
  withdrawn: "İzin geri alındı ve kaydedildi.",
  nochange: "Değişiklik yok.",
};
const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function MemberPage({ params, searchParams }: PageProps<"/admin/members/[id]">) {
  await requireAdmin("admin");
  const m = await getMemberById(Number((await params).id));
  if (!m) notFound();
  const [history, sp] = await Promise.all([consentHistory(m.id), searchParams]);
  const done = typeof sp.done === "string" ? DONE[sp.done] : undefined;
  const id = <input type="hidden" name="id" value={m.id} />;
  const btn = "rounded-lg px-3 py-2 text-sm font-medium ring-1 ring-slate-300 hover:bg-slate-50";

  return (
    <>
      <BackLink href="/admin/members">Üyeler</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight break-all">
        {m.displayName || m.email}
        {m.role === "admin" && <span className="ml-3 rounded-full bg-slate-900 px-2.5 py-0.5 align-middle text-xs font-semibold text-white">Admin</span>}
      </h1>
      <p className="mt-1 text-sm text-slate-500 break-all">{m.email}</p>
      {done && (
        <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
          {done}
        </p>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">Profil</h2>
          <dl className="mt-3 grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
            <dt className="text-slate-500">E-posta</dt>
            <dd>
              {m.verified ? "Doğrulandı" : <span className="font-medium text-amber-700">Doğrulanmadı</span>}
              {m.pendingEmail && <span className="block text-slate-500">Değişiklik bekliyor: {m.pendingEmail}</span>}
            </dd>
            <dt className="text-slate-500">Görünen ad</dt>
            <dd>{m.displayName || "—"}</dd>
            <dt className="text-slate-500">Favori takım</dt>
            <dd>{m.favoriteTeam || "—"}</dd>
            <dt className="text-slate-500">Favori pilot</dt>
            <dd>{m.favoriteDriver || "—"}</dd>
            <dt className="text-slate-500">Dil</dt>
            <dd>{m.locale.toUpperCase()}</dd>
            <dt className="text-slate-500">Katıldı</dt>
            <dd>{fmt.format(m.createdAt)}</dd>
            <dt className="text-slate-500">Son giriş</dt>
            <dd>{m.lastLoginAt ? fmt.format(m.lastLoginAt) : "—"}</dd>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            {!m.verified && (
              <>
                <form action={resendMemberVerifyAction}>
                  {id}
                  <button type="submit" disabled={!smtpConfigured()} className={`${btn} disabled:opacity-50`} title={smtpConfigured() ? "" : "SMTP ayarlı değil"}>
                    Doğrulama bağlantısı gönder
                  </button>
                </form>
                <form action={verifyMemberAction}>
                  {id}
                  <ConfirmButton message="Bu adresin üyeye ait olduğundan emin misiniz? Doğrulandı olarak işaretlenecek." className={btn}>
                    Doğrulandı olarak işaretle
                  </ConfirmButton>
                </form>
              </>
            )}
            <form action={signOutMemberAction}>
              {id}
              <ConfirmButton message="Üyenin tüm cihazlardaki oturumları kapatılsın mı?" className={btn}>
                Tüm oturumları kapat
              </ConfirmButton>
            </form>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">İletişim izinleri</h2>
          <p className="mt-1 text-xs text-slate-500">
            İzni yalnızca üye kendisi verebilir. Üye sizden e-postayla ya da başka yolla isterse buradan geri alabilirsiniz; işlem izin geçmişine
            &quot;yönetim paneli&quot; olarak kaydedilir.
          </p>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {MARKETING.map((k) => (
              <li key={k} className="flex items-center justify-between gap-4 py-2.5">
                <span>{KIND[k]}</span>
                {m.marketing[k] ? (
                  <form action={withdrawConsentAction} className="flex items-center gap-3">
                    {id}
                    <input type="hidden" name="kind" value={k} />
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">Açık</span>
                    <ConfirmButton message={`${KIND[k]} izni geri alınsın mı?`} className="text-xs text-red-600 hover:text-red-800">
                      Geri al
                    </ConfirmButton>
                  </form>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Kapalı</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200 xl:col-span-2">
          <h2 className="font-semibold">İzin geçmişi</h2>
          <p className="mt-1 text-xs text-slate-500">Verilen ve geri alınan her izin, tarihi ve nereden yapıldığıyla. Onay kanıtı olarak saklanır.</p>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Kayıt yok.</p>
          ) : (
            <table className="mt-4 w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-2 font-medium">Tarih</th>
                  <th className="py-2 font-medium">İzin</th>
                  <th className="py-2 font-medium">Durum</th>
                  <th className="py-2 font-medium">Nereden</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 whitespace-nowrap tabular-nums">{fmt.format(h.created_at)}</td>
                    <td className="py-2">{KIND[h.kind] ?? h.kind}</td>
                    <td className="py-2">{h.granted ? (h.kind === "terms" ? "Okundu" : "Verildi") : "Geri alındı"}</td>
                    <td className="py-2 text-slate-500">{SOURCE[h.source] ?? h.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 ring-1 ring-red-200 xl:col-span-2">
          <h2 className="font-semibold text-red-800">Hesabı sil</h2>
          <p className="mt-1 text-sm text-slate-600">Hesap, izin geçmişi ve bülten aboneliği kalıcı olarak silinir. Geri alınamaz.</p>
          <form action={deleteMemberAction} className="mt-4">
            {id}
            <ConfirmButton message={`${m.email} hesabı ve tüm verileri kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
              Hesabı kalıcı olarak sil
            </ConfirmButton>
          </form>
        </section>
      </div>
    </>
  );
}

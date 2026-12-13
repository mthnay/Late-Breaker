import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { smtpConfigured } from "@/lib/mailer";
import { adminDeleteMember, listMembers, MARKETING, type MarketingKind } from "@/lib/members";

export const metadata: Metadata = { title: "Üyeler" };

const KIND_LABEL: Record<MarketingKind, string> = { newsletter: "Bülten", race_alerts: "Yarış hatırlatmaları", partners: "Sponsor fırsatları" };
const COLUMN = { newsletter: "mkt_newsletter", race_alerts: "mkt_race_alerts", partners: "mkt_partners" } as const;

async function deleteMemberAction(fd: FormData) {
  "use server";
  await requireAdmin("admin");
  await adminDeleteMember(Number(fd.get("id")));
  revalidatePath("/admin/members");
}

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });

export default async function AdminMembersPage() {
  await requireAdmin("admin");
  const rows = await listMembers();
  const verified = rows.filter((m) => m.email_verified_at).length;
  const audience = (k: MarketingKind) => rows.filter((m) => m[COLUMN[k]] && m.email_verified_at).length;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Üyeler</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Sitede hesap açan ziyaretçiler. Her pazarlama izni ayrı ve isteğe bağlıdır; verilen ya da geri alınan her izin tarihiyle kaydedilir. Bülten izni
        veren ve adresini doğrulayan üyeler <Link href="/admin/newsletter" className="underline">bülten listesine</Link> kendiliğinden eklenir, izni geri alınca çıkarılır.
        Aşağıdaki listeler yalnızca adresi doğrulanmış ve o izni vermiş üyeleri içerir; gönderdiğiniz her e-postaya izinleri yönetme bağlantısını ekleyin.
      </p>
      {!smtpConfigured() && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          SMTP ayarlı olmadığı için doğrulama ve şifre sıfırlama e-postaları gönderilemiyor. Üyeler giriş yapabilir ama adreslerini doğrulayamaz ve
          şifrelerini sıfırlayamaz. Ayarlar sayfasındaki SMTP açıklamasına bakın.
        </p>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">Toplam üye</p>
          <p className="mt-1 text-2xl font-semibold">{rows.length}</p>
          <p className="text-xs text-slate-500">{verified} doğrulanmış</p>
        </div>
        {MARKETING.map((k) => (
          <div key={k} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <p className="text-xs text-slate-500">{KIND_LABEL[k]} izni</p>
            <p className="mt-1 text-2xl font-semibold">{audience(k)}</p>
            {audience(k) > 0 ? (
              <a href={`/admin/members-export?kind=${k}`} download className="text-xs font-semibold text-brand-600 hover:underline">
                CSV indir
              </a>
            ) : (
              <p className="text-xs text-slate-400">henüz kimse yok</p>
            )}
          </div>
        ))}
      </div>
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && <li className="p-10 text-center text-slate-500">Henüz üye yok.</li>}
        {rows.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {m.email}
                {m.display_name && <span className="ml-2 font-normal text-slate-500">{m.display_name}</span>}
                {!m.email_verified_at && (
                  <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">Doğrulanmadı</span>
                )}
              </p>
              <p className="text-xs text-slate-500">
                Katıldı {fmt.format(m.created_at)}
                {m.last_login_at && ` · son giriş ${fmt.format(m.last_login_at)}`}
                {m.favorite_team && ` · ${m.favorite_team}`}
                {" · İzinler: "}
                {MARKETING.filter((k) => m[COLUMN[k]]).map((k) => KIND_LABEL[k]).join(", ") || "yok"}
              </p>
            </div>
            <form action={deleteMemberAction}>
              <input type="hidden" name="id" value={m.id} />
              <ConfirmButton message={`${m.email} hesabı ve tüm verileri kalıcı olarak silinsin mi?`} className="text-sm text-red-600 hover:text-red-800">
                Sil
              </ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}

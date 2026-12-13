import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCE_INFO, CAMPAIGN_STATUS as STATUS, listCampaigns } from "@/lib/campaigns";
import { smtpConfigured } from "@/lib/mailer";

export const metadata: Metadata = { title: "E-posta gönder" };

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function CampaignsPage() {
  await requireAdmin("admin");
  const rows = await listCampaigns();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">E-posta gönder</h1>
        <Link href="/admin/campaigns/new" className="btn-primary">
          Yeni e-posta
        </Link>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Bülten abonelerine ya da izin veren üyelere panelden e-posta gönderin. Önce taslak kaydedilir; kendinize deneme gönderip önizledikten sonra
        gönderimi başlatırsınız. Her e-postaya alıcının kişisel çıkış / izin yönetme bağlantısı otomatik eklenir.
      </p>
      {!smtpConfigured() && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          SMTP ayarlı değil: taslak yazabilirsiniz ama deneme ve gönderim yapılamaz.
        </p>
      )}
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && <li className="p-10 text-center text-slate-500">Henüz e-posta yok.</li>}
        {rows.map((c) => {
          const [label, cls] = STATUS[c.status];
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/campaigns/${c.id}`} className="font-medium text-brand-700 hover:underline">
                  {c.subject_tr}
                </Link>
                <p className="text-xs text-slate-500">
                  {AUDIENCE_INFO[c.audience].label} · {c.created_by} · {fmt.format(c.started_at ?? c.created_at)}
                  {c.total > 0 && ` · ${c.sent}/${c.total} gönderildi${c.failed ? `, ${c.failed} hata` : ""}`}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${cls}`}>{label}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

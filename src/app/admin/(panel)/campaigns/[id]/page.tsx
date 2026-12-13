import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cancelCampaignAction, deleteCampaignAction, sendCampaignAction } from "@/app/admin/campaign-actions";
import { CampaignForm, LiveRefresh, TestSendForm } from "@/components/admin/CampaignForms";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { BackLink } from "@/components/admin/ContentList";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCE_INFO, AUDIENCES, CAMPAIGN_STATUS as STATUS, audienceSizes, campaignCounts, failedRecipients, getCampaign, previewHtml } from "@/lib/campaigns";
import { smtpConfigured } from "@/lib/mailer";
import { getSettingsFresh } from "@/lib/settings";

export const metadata: Metadata = { title: "E-posta" };

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });
const DONE: Record<string, string> = { saved: "Taslak kaydedildi.", nosmtp: "SMTP ayarlı olmadığı için gönderim başlatılamadı." };

export default async function CampaignPage({ params, searchParams }: PageProps<"/admin/campaigns/[id]">) {
  await requireAdmin("admin");
  const c = await getCampaign(Number((await params).id));
  if (!c) notFound();
  const sp = await searchParams;
  const done = typeof sp.done === "string" ? DONE[sp.done] : undefined;
  const [label, cls] = STATUS[c.status];
  const id = <input type="hidden" name="id" value={c.id} />;

  if (c.status === "draft") {
    const [sizes, settings] = await Promise.all([audienceSizes(), getSettingsFresh()]);
    const size = sizes[c.audience];
    return (
      <>
        <BackLink href="/admin/campaigns">E-posta gönder</BackLink>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{c.subject_tr}</h1>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${cls}`}>{label}</span>
        </div>
        {done && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">{done}</p>}

        <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">Önizleme ve gönderim</h2>
          <p className="mt-1 text-sm text-slate-500">
            Alıcılar: <strong>{AUDIENCE_INFO[c.audience].label}</strong> · şu an <strong>{size}</strong> kişi. Liste gönderim başladığı anda sabitlenir.
          </p>
          <div className="mt-4 grid gap-6 xl:grid-cols-2">
            {(["tr", "en"] as const).map((l) => (
              <figure key={l}>
                <figcaption className="mb-2 text-xs font-semibold text-slate-500 uppercase">{l === "tr" ? "Türkçe" : "English"}{l === "en" && !c.subject_en ? " (Türkçe sürüm gider)" : ""}</figcaption>
                <iframe title={`Önizleme ${l}`} srcDoc={previewHtml(c, l)} sandbox="" className="h-[28rem] w-full rounded-xl bg-slate-100 ring-1 ring-slate-200" />
              </figure>
            ))}
          </div>
          <div className="mt-6 border-t border-slate-100 pt-5">
            <TestSendForm id={c.id} defaultTo={String(settings.notify_email ?? "")} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <form action={sendCampaignAction}>
              {id}
              <ConfirmButton
                message={`"${c.subject_tr}" şimdi ${size} kişiye gönderilsin mi? Başladıktan sonra geri alınamaz (durdurulabilir).`}
                disabled={!smtpConfigured() || size === 0}
                className="btn-primary px-6 py-3 disabled:opacity-50"
              >
                {size} kişiye gönder
              </ConfirmButton>
            </form>
            {!smtpConfigured() && <span className="text-sm text-amber-700">SMTP ayarlı değil.</span>}
            {smtpConfigured() && size === 0 && <span className="text-sm text-slate-500">Bu grupta henüz kimse yok.</span>}
            <form action={deleteCampaignAction} className="ml-auto">
              {id}
              <ConfirmButton message="Taslak silinsin mi?" className="text-sm text-red-600 hover:text-red-800">
                Taslağı sil
              </ConfirmButton>
            </form>
          </div>
        </section>

        <h2 className="mt-10 mb-4 text-lg font-semibold">Düzenle</h2>
        <CampaignForm initial={{ ...c, id: c.id }} audiences={AUDIENCES.map((a) => ({ value: a, ...AUDIENCE_INFO[a], size: sizes[a] }))} />
      </>
    );
  }

  const [counts, failed] = await Promise.all([campaignCounts(c.id), failedRecipients(c.id)]);
  const pct = counts.total ? Math.round(((counts.sent + counts.failed) / counts.total) * 100) : 100;
  return (
    <>
      {c.status === "sending" && <LiveRefresh />}
      <BackLink href="/admin/campaigns">E-posta gönder</BackLink>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{c.subject_tr}</h1>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${cls}`}>{label}</span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        {AUDIENCE_INFO[c.audience].label} · {c.created_by}
        {c.started_at && ` · başladı ${fmt.format(c.started_at)}`}
        {c.finished_at && ` · bitti ${fmt.format(c.finished_at)}`}
      </p>
      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            ["Alıcı", counts.total],
            ["Gönderildi", counts.sent],
            ["Bekliyor", counts.pending],
            ["Hata", counts.failed],
          ].map(([k, n]) => (
            <div key={k}>
              <p className="text-xs text-slate-500">{k}</p>
              <p className="text-2xl font-semibold tabular-nums">{n}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`%${pct} tamamlandı`}>
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        {c.status === "sending" && (
          <form action={cancelCampaignAction} className="mt-5">
            {id}
            <ConfirmButton message="Gönderim durdurulsun mu? Kalan alıcılara gönderilmez." className="text-sm text-red-600 hover:text-red-800">
              Gönderimi durdur
            </ConfirmButton>
          </form>
        )}
      </section>
      {failed.length > 0 && (
        <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="font-semibold">Gönderilemeyenler</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {failed.map((f) => (
              <li key={f.email} className="py-2">
                {f.email} <span className="block text-xs text-slate-500">{f.error}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="mb-3 font-semibold">Gönderilen e-posta</h2>
        <iframe title="Gönderilen e-posta" srcDoc={previewHtml(c, "tr")} sandbox="" className="h-[28rem] w-full rounded-xl bg-slate-100 ring-1 ring-slate-200" />
      </section>
    </>
  );
}

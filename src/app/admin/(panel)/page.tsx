import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { StatusBadge, ago } from "@/components/admin/news-ui";
import { draftsBy, reviewQueue } from "@/lib/editorial";
import { getDashboardCounts, latestNewRequests, latestRegistrations, upcomingEvents } from "@/lib/dashboard";
import { formatDate, serviceLabel } from "@/lib/format";
import { smtpConfigured } from "@/lib/mailer";
import { getSettingsFresh } from "@/lib/settings";

export const metadata: Metadata = { title: "Özet" };

const num = new Intl.NumberFormat("tr-TR");
const day = new Intl.DateTimeFormat("tr-TR", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
const REG_STATUS: Record<string, string> = { pending: "Ödeme bekliyor", paid: "Onaylandı", waitlist: "Bekleme listesi", cancelled: "İptal" };

export default async function DashboardPage() {
  const me = await requireAdmin();
  const isAdmin = me.role === "admin";
  const settings = await getSettingsFresh();
  const [counts, events, requests, regs, queue, drafts] = await Promise.all([
    getDashboardCounts(Number(settings.payment_days) || 3),
    upcomingEvents(),
    isAdmin ? latestNewRequests() : Promise.resolve([]),
    isAdmin ? latestRegistrations() : Promise.resolve([]),
    reviewQueue(),
    draftsBy(me.username),
  ]);

  const change = counts.viewsPrevWeek ? Math.round(((counts.viewsWeek - counts.viewsPrevWeek) / counts.viewsPrevWeek) * 100) : null;

  // Things worth fixing, most important first.
  const todo: { text: string; href: string }[] = [];
  if (!me.twoFactor) todo.push({ text: "Hesabınızda iki adımlı doğrulama kapalı.", href: "/admin/account" });
  if (isAdmin) {
    if (!smtpConfigured()) todo.push({ text: "SMTP ayarlı değil: bildirimler, kayıt e-postaları, hatırlatmalar ve bülten onayı gönderilemiyor.", href: "/admin/settings" });
    else if (!settings.notify_email) todo.push({ text: "Bildirim e-postası girilmemiş: yeni talep ve kayıtlardan haberiniz olmaz.", href: "/admin/settings" });
    if (queue.length) todo.push({ text: `${queue.length} haber onayınızı bekliyor.`, href: "/admin/news?filter=review" });
    if (counts.overdueRegs) todo.push({ text: `${counts.overdueRegs} kaydın ödeme süresi geçti; ödemeyi kontrol edin ya da kaydı iptal edin.`, href: "/admin/registrations" });
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Merhaba, {me.username}</h1>
      <p className="mt-1 text-sm text-slate-500">Sitedeki son durumun özeti.</p>

      {todo.length > 0 && (
        <ul className="mt-6 space-y-2" aria-label="Yapılacaklar">
          {todo.map((t) => (
            <li key={t.text}>
              <Link href={t.href} className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
                <span aria-hidden>⚠</span>
                <span>{t.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="Hızlı işlemler">
        {[
          ["/admin/news/new", "+ Yeni haber"],
          ["/admin/bulletins/new", "+ Üye bülteni sayısı"],
          ...(isAdmin ? [["/admin/campaigns/new", "✉ E-posta gönder"]] : []),
          ["/admin/events/new", "+ Etkinlik"],
          ["/admin/search", "⌕ Panelde ara"],
        ].map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="block rounded-full bg-white px-4 py-2 font-medium ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-400">
              {label}
            </Link>
          </li>
        ))}
      </ul>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {isAdmin && <Tile href="/admin/requests" label="Yeni talep" value={counts.newRequests} note={counts.newRequests ? "yanıt bekliyor" : "bekleyen talep yok"} />}
        {isAdmin && (
          <Tile
            href="/admin/registrations"
            label="Ödeme bekleyen kayıt"
            value={counts.pendingRegs}
            note={[counts.overdueRegs && `${counts.overdueRegs} tanesinin süresi geçti`, counts.waitlistRegs && `${counts.waitlistRegs} kişi bekleme listesinde`].filter(Boolean).join(" · ") || "yaklaşan etkinlikler için"}
            warn={counts.overdueRegs > 0}
          />
        )}
        <Tile
          href="/admin/stats?days=7"
          label="Son 7 gün görüntüleme"
          value={counts.viewsWeek}
          note={change === null ? "önceki hafta verisi yok" : `${change >= 0 ? "▲" : "▼"} %${Math.abs(change)} önceki haftaya göre`}
        />
        {isAdmin && (
          <Tile
            href="/admin/newsletter"
            label="Bülten abonesi"
            value={counts.subscribers}
            note={counts.unconfirmedSubscribers ? `${counts.unconfirmedSubscribers} kişi onay bekliyor` : "onaylı aboneler"}
          />
        )}
        {isAdmin && (
          <Tile
            href="/admin/members"
            label="Üye"
            value={counts.members}
            note={[`son 7 günde +${counts.membersWeek}`, counts.unverifiedMembers && `${counts.unverifiedMembers} doğrulanmadı`].filter(Boolean).join(" · ")}
          />
        )}
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title={isAdmin ? "Onay bekleyen haberler" : "Taslaklarım"} more={{ href: "/admin/news/new", label: "Yeni haber" }}>
          {(isAdmin ? queue : drafts).length === 0 ? (
            <Empty>{isAdmin ? "Onay bekleyen haber yok." : "Üzerinde çalıştığınız taslak yok. Bir şablon ya da yarış sonucundan yeni haber başlatın."}</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {isAdmin
                ? queue.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <Link href={`/admin/news/${p.id}`} className="min-w-0 truncate font-medium text-brand-700 hover:underline">
                        {p.title_tr}
                      </Link>
                      <span className="shrink-0 text-slate-400">
                        {p.updated_by || p.created_by}
                        {p.submitted_at ? ` · ${ago(p.submitted_at)}` : ""}
                      </span>
                    </li>
                  ))
                : drafts.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <Link href={`/admin/news/${p.id}`} className="min-w-0 truncate font-medium text-brand-700 hover:underline">
                        {p.title_tr}
                      </Link>
                      <span className="flex shrink-0 items-center gap-2 text-slate-400">
                        {ago(p.updated_at)} <StatusBadge status={p.status} publishedAt={p.updated_at} />
                      </span>
                    </li>
                  ))}
            </ul>
          )}
        </Card>

        <Card title="Yaklaşan etkinlikler" more={{ href: "/admin/events", label: "Takvim" }}>
          {events.length === 0 ? (
            <Empty>Yaklaşan etkinlik yok. Takvimden yeni bir etkinlik ekleyin.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {events.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <div className="min-w-0">
                    <Link href={`/admin/events/${e.id}`} className="font-medium text-brand-700 hover:underline">
                      {e.title}
                    </Link>
                    <div className="text-sm text-slate-500">
                      {day.format(new Date(e.starts_at))}
                      {e.city ? ` · ${e.city}` : ""}
                    </div>
                  </div>
                  {(e.reg_open || e.taken > 0) && (
                    <Link href={`/admin/registrations?event=${e.id}`} className="text-right text-sm">
                      <span className="font-medium tabular-nums">
                        {e.taken}
                        {e.reg_capacity ? ` / ${e.reg_capacity}` : ""}
                      </span>{" "}
                      <span className="text-slate-500">kayıt</span>
                      {e.reg_capacity ? <Fill taken={e.taken} capacity={e.reg_capacity} /> : null}
                      {(e.pending > 0 || e.waitlist > 0) && (
                        <span className="block text-xs text-slate-500">
                          {[e.pending && `${e.pending} ödeme bekliyor`, e.waitlist && `${e.waitlist} beklemede`].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {isAdmin ? (
          <div className="grid gap-6">
            <Card title="Yeni talepler" more={{ href: "/admin/requests", label: "Tümü" }}>
              {requests.length === 0 ? (
                <Empty>Yanıt bekleyen talep yok.</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {requests.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <Link href={`/admin/requests/${r.id}`} className="font-medium text-brand-700 hover:underline">
                        {r.name}
                      </Link>
                      <span className="truncate text-slate-500">{serviceLabel(r)}</span>
                      <span className="shrink-0 text-slate-400">{formatDate(r.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Son kayıtlar" more={{ href: "/admin/registrations", label: "Tümü" }}>
              {regs.length === 0 ? (
                <Empty>Henüz kayıt yok.</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {regs.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                      <span>
                        <Link href={`/admin/registrations?event=${r.event_id}`} className="font-medium text-brand-700 hover:underline">
                          {r.name}
                        </Link>{" "}
                        <span className="font-mono text-xs text-slate-500">{r.code}</span>
                        <span className="block text-slate-500">{r.event_title}</span>
                      </span>
                      <span className="text-right text-slate-500">
                        {REG_STATUS[r.status] ?? r.status}
                        <span className="block text-xs text-slate-400">{formatDate(r.created_at)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        ) : (
          <Card title="Hızlı bağlantılar">
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {[
                ["/admin/events/new", "Yeni etkinlik"],
                ["/admin/news/new", "Yeni haber"],
                ["/admin/gallery", "Galeri"],
                ["/admin/team", "Takım"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="block rounded-xl px-4 py-3 ring-1 ring-slate-200 hover:bg-slate-50">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}

function Tile({ href, label, value, note, warn }: { href: string; label: string; value: number; note: string; warn?: boolean }) {
  return (
    <Link href={href} className="block rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition hover:ring-slate-400">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">{num.format(value)}</dd>
      <p className={`mt-1 text-xs ${warn ? "font-medium text-amber-700" : "text-slate-500"}`}>{note}</p>
    </Link>
  );
}

function Card({ title, more, children }: { title: string; more?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {more && (
          <Link href={more.href} className="text-sm text-slate-500 hover:text-slate-900">
            {more.label} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

function Fill({ taken, capacity }: { taken: number; capacity: number }) {
  const pct = Math.min(100, Math.round((taken / capacity) * 100));
  return (
    <span className="mt-1 ml-auto block h-1.5 w-28 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`%${pct} dolu`}>
      <span className={`block h-full rounded-full ${pct >= 100 ? "bg-brand-600" : "bg-slate-700"}`} style={{ width: `${pct}%` }} />
    </span>
  );
}

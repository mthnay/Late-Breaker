import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import { promoteWaitlist } from "@/lib/registration-jobs";
import { sendRegistrationMail } from "@/lib/registration-mail";
import {
  deleteRegistration,
  getRegistration,
  isRegStatus,
  listRegistrationEvents,
  listRegistrations,
  setRegistrationStatus,
  type AdminRegistration,
  type RegStatus,
} from "@/lib/registrations";

export const metadata: Metadata = { title: "Kayıtlar" };

async function setStatusAction(fd: FormData) {
  "use server";
  await requireAdmin("admin");
  const id = Number(fd.get("id"));
  const status = fd.get("status");
  if (!isRegStatus(status)) return;
  const before = await setRegistrationStatus(id, status);
  if (before && fd.get("notify") === "on") {
    const after = await getRegistration(id);
    if (after) await sendRegistrationMail(after, status);
  }
  // A cancellation frees a place: the next person on the waitlist gets it automatically.
  if (before) await promoteWaitlist(before.event_id);
  if (before) await logFromSession("Kayıt durumunu değiştirdi", `#${id}`, String(status));
  revalidatePath("/admin/registrations");
}

async function deleteAction(fd: FormData) {
  "use server";
  await requireAdmin("admin");
  const reg = await getRegistration(Number(fd.get("id")));
  if (!reg) return;
  await deleteRegistration(reg.id);
  await logFromSession("Kaydı sildi", `${reg.name} (${reg.code})`);
  await promoteWaitlist(reg.event_id);
  revalidatePath("/admin/registrations");
}

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });
const money = (n: number | null) => (n ? `${new Intl.NumberFormat("tr-TR").format(n)} ₺` : "Ücretsiz");

const STATUS: Record<RegStatus, { label: string; tone: string }> = {
  pending: { label: "Ödeme bekliyor", tone: "bg-amber-100 text-amber-800" },
  paid: { label: "Onaylandı", tone: "bg-emerald-100 text-emerald-800" },
  waitlist: { label: "Bekleme listesi", tone: "bg-slate-100 text-slate-700" },
  cancelled: { label: "İptal", tone: "bg-red-100 text-red-700" },
};

const LEVEL: Record<string, string> = { beginner: "Yeni", intermediate: "Birkaç pist günü", advanced: "Düzenli", racer: "Lisanslı yarışçı" };

/** The buttons that make sense for each status. */
const NEXT: Record<RegStatus, [RegStatus, string][]> = {
  pending: [["paid", "Ödeme alındı"], ["cancelled", "İptal et"]],
  paid: [["pending", "Ödemeyi geri al"], ["cancelled", "İptal et"]],
  waitlist: [["pending", "Yer aç (ödeme iste)"], ["paid", "Onayla"], ["cancelled", "İptal et"]],
  cancelled: [["pending", "Yeniden aç"]],
};

export default async function AdminRegistrationsPage({ searchParams }: PageProps<"/admin/registrations">) {
  await requireAdmin("admin");
  const sp = await searchParams;
  const events = await listRegistrationEvents();
  const selected = Number(sp.event) || events[0]?.id;
  const event = events.find((e) => e.id === selected);
  const rows = event ? await listRegistrations(event.id) : [];
  const filter = isRegStatus(sp.status) ? sp.status : null;
  const shown = filter ? rows.filter((r) => r.status === filter) : rows;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Kayıtlar</h1>
        {event && rows.length > 0 && (
          <a href={`/admin/registrations-export?event=${event.id}`} download className="btn-primary">
            CSV indir ({rows.length})
          </a>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Online kayıt açık etkinliklerin katılımcıları. Havale/EFT açıklamasındaki <strong>kayıt kodunu</strong> buradaki kodla eşleştirip
        &quot;Ödeme alındı&quot;ya basın. Durum değiştiğinde katılımcıya e-posta gider (SMTP ayarlıysa). Online kaydı etkinlik düzenleme sayfasından
        açarsınız.
      </p>

      {events.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-white p-10 text-center text-slate-500 ring-1 ring-slate-200">
          Henüz online kayıt açık bir etkinlik yok. <Link href="/admin/events" className="text-brand-600 hover:underline">Takvim</Link> → etkinlik →
          &quot;Online kayıt&quot; bölümünden açabilirsiniz.
        </div>
      ) : (
        <>
          <nav className="mt-6 flex gap-3 overflow-x-auto pb-2" aria-label="Etkinlikler">
            {events.map((e) => {
              const taken = e.pending + e.paid;
              return (
                <Link
                  key={e.id}
                  href={`/admin/registrations?event=${e.id}`}
                  aria-current={e.id === selected ? "page" : undefined}
                  className="min-w-56 shrink-0 rounded-2xl bg-white p-4 ring-1 ring-slate-200 transition hover:ring-slate-400 aria-[current=page]:ring-2 aria-[current=page]:ring-brand-600"
                >
                  <p className="truncate font-semibold">{e.title}</p>
                  <p className="text-xs text-slate-500">
                    {fmt.format(new Date(e.starts_at))} · {e.reg_open ? "kayıt açık" : "kayıt kapalı"}
                  </p>
                  <p className="mt-2 text-sm">
                    <strong>{taken}</strong>
                    {e.reg_capacity ? ` / ${e.reg_capacity}` : ""} yer · <span className="text-amber-700">{e.pending} bekliyor</span>
                    {e.waitlist > 0 && <span className="text-slate-500"> · {e.waitlist} sırada</span>}
                  </p>
                </Link>
              );
            })}
          </nav>

          {event && (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
                <FilterLink event={event.id} status={null} active={!filter} label={`Tümü (${rows.length})`} />
                {(Object.keys(STATUS) as RegStatus[]).map((s) => (
                  <FilterLink key={s} event={event.id} status={s} active={filter === s} label={`${STATUS[s].label} (${rows.filter((r) => r.status === s).length})`} />
                ))}
                <span className="ml-auto text-slate-500">
                  Ücret: {money(event.reg_price)} · Tahsil edilen:{" "}
                  <strong className="text-slate-900">{money(rows.filter((r) => r.status === "paid").reduce((sum, r) => sum + (r.amount ?? 0), 0) || null)}</strong>
                </span>
              </div>
              <ul className="mt-4 space-y-3">
                {shown.length === 0 && <li className="rounded-2xl bg-white p-10 text-center text-slate-500 ring-1 ring-slate-200">Bu listede kayıt yok.</li>}
                {shown.map((r) => (
                  <Row key={r.id} r={r} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </>
  );
}

function FilterLink({ event, status, active, label }: { event: number; status: RegStatus | null; active: boolean; label: string }) {
  return (
    <Link
      href={`/admin/registrations?event=${event}${status ? `&status=${status}` : ""}`}
      aria-current={active ? "page" : undefined}
      className="rounded-full px-3 py-1.5 ring-1 ring-slate-200 hover:bg-slate-100 aria-[current=page]:bg-slate-900 aria-[current=page]:text-white aria-[current=page]:ring-slate-900"
    >
      {label}
    </Link>
  );
}

function Row({ r }: { r: AdminRegistration }) {
  const s = STATUS[r.status];
  return (
    <li className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div className="min-w-48">
          <p className="font-mono text-lg font-semibold tracking-wide">{r.code}</p>
          <span className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.tone}`}>{s.label}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{r.name}</p>
          <p className="text-sm text-slate-600">
            <a href={`mailto:${r.email}`} className="hover:underline">
              {r.email}
            </a>{" "}
            ·{" "}
            <a href={`tel:${r.phone.replace(/[^0-9+]/g, "")}`} className="hover:underline">
              {r.phone}
            </a>
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {r.vehicle || "Araç belirtilmedi"} · {LEVEL[r.experience]} · Acil: {r.emergency_name} ({r.emergency_phone})
          </p>
          {r.notes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm whitespace-pre-line text-slate-700">{r.notes}</p>}
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">{money(r.amount)}</p>
          <p className="text-xs text-slate-500">{fmt.format(new Date(r.created_at))}</p>
          <p className="text-xs text-slate-400">{r.locale.toUpperCase()}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        {NEXT[r.status].map(([to, label]) => (
          <form key={to} action={setStatusAction} className="contents">
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="status" value={to} />
            <input type="hidden" name="notify" value="on" />
            {to === "cancelled" ? (
              <ConfirmButton message={`${r.code} (${r.name}) iptal edilsin mi? Katılımcıya e-posta gider.`} className="btn-ghost px-3 py-1.5 text-sm text-red-600">
                {label}
              </ConfirmButton>
            ) : (
              <button type="submit" className={`px-3 py-1.5 text-sm ${to === "paid" ? "btn-primary" : "btn-ghost"}`}>
                {label}
              </button>
            )}
          </form>
        ))}
        <form action={deleteAction} className="ml-auto">
          <input type="hidden" name="id" value={r.id} />
          <ConfirmButton message={`${r.code} kaydı tamamen silinsin mi? Bu geri alınamaz (e-posta gönderilmez).`} className="text-sm text-slate-400 hover:text-red-600">
            Sil
          </ConfirmButton>
        </form>
      </div>
    </li>
  );
}

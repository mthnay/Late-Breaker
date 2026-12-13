import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import { smtpConfigured } from "@/lib/mailer";
import { CONFIRM_DAYS, deleteSubscriber, listSubscribers } from "@/lib/newsletter";

export const metadata: Metadata = { title: "Bülten aboneleri" };

async function deleteSubscriberAction(fd: FormData) {
  "use server";
  await requireAdmin("admin");
  await deleteSubscriber(Number(fd.get("id")));
  await logFromSession("Bülten abonesini sildi", `#${fd.get("id")}`);
  revalidatePath("/admin/newsletter");
}

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function AdminNewsletterPage() {
  await requireAdmin("admin");
  const rows = await listSubscribers();
  const confirmed = rows.filter((s) => s.confirmed_at).length;
  const pending = rows.length - confirmed;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Bülten aboneleri</h1>
        {confirmed > 0 && (
          <a href="/admin/newsletter-export" download className="btn-primary">
            CSV indir ({confirmed})
          </a>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Formu dolduran kişiye bir onay e-postası gider; adres yalnızca o e-postadaki bağlantıyla onaylanınca aboneliğe geçer (çift onay).
        {` ${CONFIRM_DAYS} gün içinde onaylanmayan kayıtlar kendiliğinden silinir.`} CSV dosyası yalnızca onaylı aboneleri ve her birinin
        kişisel abonelikten çıkma bağlantısını içerir; gönderdiğiniz her e-postaya bu bağlantıyı ekleyin.
      </p>
      {!smtpConfigured() && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          SMTP ayarlı olmadığı için onay e-postaları gönderilemiyor; yeni kayıtlar onay bekliyor olarak kalır. Ayarlar sayfasındaki
          SMTP açıklamasına bakın.
        </p>
      )}
      <p className="mt-6 text-sm text-slate-600">
        <strong>{confirmed}</strong> onaylı abone{pending > 0 && <> · <strong>{pending}</strong> onay bekliyor</>}
      </p>
      <ul className="mt-3 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && <li className="p-10 text-center text-slate-500">Henüz abone yok.</li>}
        {rows.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {s.email}
                {!s.confirmed_at && (
                  <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                    Onay bekliyor
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500">
                {s.confirmed_at ? `Onaylandı ${fmt.format(new Date(s.confirmed_at))}` : `Kaydoldu ${fmt.format(new Date(s.created_at))}`} ·{" "}
                {s.locale.toUpperCase()}
              </p>
            </div>
            <form action={deleteSubscriberAction}>
              <input type="hidden" name="id" value={s.id} />
              <ConfirmButton message={`${s.email} listeden silinsin mi?`} className="text-sm text-red-600 hover:text-red-800">
                Sil
              </ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}

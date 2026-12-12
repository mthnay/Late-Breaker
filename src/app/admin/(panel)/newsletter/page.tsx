import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { deleteSubscriber, listSubscribers } from "@/lib/newsletter";

export const metadata: Metadata = { title: "Bülten aboneleri" };

async function deleteSubscriberAction(fd: FormData) {
  "use server";
  await requireAdmin("admin");
  await deleteSubscriber(Number(fd.get("id")));
  revalidatePath("/admin/newsletter");
}

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function AdminNewsletterPage() {
  await requireAdmin("admin");
  const rows = await listSubscribers();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Bülten aboneleri</h1>
        {rows.length > 0 && (
          <a href="/admin/newsletter-export" download className="btn-primary">
            CSV indir ({rows.length})
          </a>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Sitenin alt kısmındaki bülten formundan, açık rıza ile kaydolan adresler. CSV dosyası her abonenin kişisel abonelikten
        çıkma bağlantısını da içerir; gönderdiğiniz her e-postaya bu bağlantıyı ekleyin.
      </p>
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {rows.length === 0 && <li className="p-10 text-center text-slate-500">Henüz abone yok.</li>}
        {rows.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{s.email}</p>
              <p className="text-xs text-slate-500">
                {fmt.format(new Date(s.created_at))} · {s.locale.toUpperCase()}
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

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { formatDate, serviceLabel, STATUS_LABELS, STATUS_STYLES } from "@/lib/format";
import { getRequest } from "@/lib/requests";
import { deleteRequestAction, setRequestStatusAction } from "../../../actions";

export const metadata: Metadata = { title: "Talep" };

export default async function RequestPage({ params }: PageProps<"/admin/requests/[id]">) {
  await requireAdmin("admin");
  const { id } = await params;
  const request = await getRequest(id);
  if (!request) notFound();

  const rows: [string, React.ReactNode][] = [
    ["E-posta", <a key="e" href={`mailto:${request.email}`} className="text-brand-700 hover:underline">{request.email}</a>],
    ["Telefon", request.phone ?? "—"],
    ["Kulüp / Şirket", request.company ?? "—"],
    ["Konu", serviceLabel(request)],
    ["Araç / deneyim", request.details ?? "—"],
    ["Dil", request.locale?.toUpperCase() ?? "—"],
    ["Tarih", formatDate(request.created_at)],
    ["IP", request.ip ?? "—"],
  ];

  return (
    <>
      <Link href="/admin/requests" className="text-sm text-slate-500 hover:text-slate-900">
        ← Talepler
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{request.name}</h1>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${STATUS_STYLES[request.status]}`}>
          {STATUS_LABELS[request.status]}
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h2 className="text-sm font-medium text-slate-500">Mesaj</h2>
          <p className="mt-3 leading-7 whitespace-pre-wrap">{request.message}</p>
          <a
            href={`mailto:${request.email}?subject=${encodeURIComponent("Talebiniz hakkında")}`}
            className="btn-primary mt-6"
          >
            E-posta ile yanıtla
          </a>
        </section>

        <aside className="space-y-6">
          <dl className="rounded-2xl bg-white p-6 text-sm ring-1 ring-slate-200">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-100 py-2 last:border-0">
                <dt className="text-slate-500">{k}</dt>
                <dd className="text-right break-all">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-2">
            {(["read", "archived", "new"] as const)
              .filter((s) => s !== request.status)
              .map((s) => (
                <form key={s} action={setRequestStatusAction}>
                  <input type="hidden" name="id" value={request.id} />
                  <input type="hidden" name="status" value={s} />
                  <button type="submit" className="btn-ghost bg-white">
                    {s === "archived" ? "Arşivle" : s === "new" ? "Yeni olarak işaretle" : "Okundu yap"}
                  </button>
                </form>
              ))}
            <form action={deleteRequestAction}>
              <input type="hidden" name="id" value={request.id} />
              <ConfirmButton message="Bu talep kalıcı olarak silinsin mi?" className="btn border border-red-200 bg-white text-red-600 hover:bg-red-50">
                Sil
              </ConfirmButton>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}

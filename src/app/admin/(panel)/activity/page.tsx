import type { Metadata } from "next";
import { activityUsers, listActivity } from "@/lib/activity";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "İşlem geçmişi" };

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireAdmin("admin");
  const sp = await searchParams;
  const user = typeof sp.user === "string" ? sp.user : "";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const [rows, users] = await Promise.all([listActivity({ user: user || undefined, q: q || undefined, limit: 300 }), activityUsers()]);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">İşlem geçmişi</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Panelde kimin neyi ne zaman değiştirdiği: içerik ekleme, düzenleme, silme, yayına alma; üye, kullanıcı ve ayar işlemleri; e-posta gönderimleri ve
        girişler. En yeni 300 kayıt gösterilir.
      </p>
      <form className="mt-5 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">
          Kullanıcı
          <select name="user" defaultValue={user} className="field">
            <option value="">Hepsi</option>
            {users.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          İçinde geçen
          <input name="q" defaultValue={q} placeholder="ör. haber, sildi, e-posta" className="field w-64" />
        </label>
        <button type="submit" className="btn-primary">
          Filtrele
        </button>
      </form>
      <div className="mt-6 overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Zaman</th>
              <th className="px-4 py-3 font-medium">Kullanıcı</th>
              <th className="px-4 py-3 font-medium">İşlem</th>
              <th className="px-4 py-3 font-medium">Ne</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  Kayıt yok.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 tabular-nums">{fmt.format(r.created_at)}</td>
                <td className="px-4 py-2.5 font-medium">{r.username}</td>
                <td className="px-4 py-2.5">{r.action}</td>
                <td className="px-4 py-2.5 text-slate-600">
                  {r.target}
                  {r.detail && <span className="block text-xs text-slate-400">{r.detail}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { deleteUserAction, resetUser2faAction, setRoleAction } from "@/app/admin/account-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { CreateUserForm, ResetPasswordButton } from "@/components/admin/UserForms";
import { listUsers } from "@/lib/admin-users";
import { requireAdmin, ROLE_LABELS } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Kullanıcılar" };

export default async function UsersPage() {
  const me = await requireAdmin("admin");
  const users = await listUsers();
  const admins = users.filter((u) => u.role === "admin").length;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Kullanıcılar</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        <strong className="text-slate-700">Yönetici</strong> her şeye erişir. <strong className="text-slate-700">Editör</strong> takvim, sonuçlar, takım, haberler,
        programlar, sponsorlar, galeri ve istatistikleri düzenler; kişisel veri içeren talepler, kayıtlar ve bülten aboneleriyle ayarlar ve kullanıcılar ona kapalıdır.
        Her kullanıcının{" "}
        <Link href="/admin/account" className="underline underline-offset-2">
          Hesabım
        </Link>{" "}
        sayfasından iki adımlı doğrulamayı açmasını öneririz.
      </p>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="mb-4 font-semibold">Yeni kullanıcı</h2>
        <CreateUserForm />
      </section>

      <ul className="mt-6 space-y-3">
        {users.map((u) => {
          const self = u.id === me.id;
          const lastAdmin = u.role === "admin" && admins <= 1;
          return (
            <li key={u.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">
                    {u.username}
                    {self && <span className="ml-2 text-xs font-normal text-slate-500">(siz)</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {u.two_factor ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">2FA açık</span>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">2FA kapalı</span>
                    )}
                    <span>{u.last_login_at ? `son giriş ${formatDate(u.last_login_at)}` : "henüz giriş yapmadı"}</span>
                    <span>· eklendi {formatDate(u.created_at)}</span>
                  </p>
                </div>
                <form action={setRoleAction.bind(null, u.id)} className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`role-${u.id}`}>
                    Rol
                  </label>
                  <select id={`role-${u.id}`} name="role" defaultValue={u.role} disabled={lastAdmin} className="field mt-0 w-36 py-1.5">
                    {Object.entries(ROLE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <button type="submit" disabled={lastAdmin} className="btn-ghost py-1.5">
                    Kaydet
                  </button>
                </form>
              </div>
              {lastAdmin && <p className="mt-2 text-xs text-slate-500">Tek yönetici olduğu için rolü değiştirilemez ve silinemez.</p>}
              {!self && (
                <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-2 border-t border-slate-100 pt-4">
                  <ResetPasswordButton id={u.id} username={u.username} />
                  {u.two_factor && (
                    <form action={resetUser2faAction.bind(null, u.id)}>
                      <ConfirmButton
                        message={`"${u.username}" için iki adımlı doğrulama kaldırılsın mı? Telefonunu kaybettiyse kullanın; sonra kendisi yeniden açmalı.`}
                        className="text-sm text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
                      >
                        2FA&apos;yı sıfırla
                      </ConfirmButton>
                    </form>
                  )}
                  {!lastAdmin && (
                    <form action={deleteUserAction.bind(null, u.id)} className="ml-auto">
                      <ConfirmButton message={`"${u.username}" silinsin mi? Panele erişimi hemen kesilir.`} className="text-sm text-red-600 hover:underline">
                        Sil
                      </ConfirmButton>
                    </form>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

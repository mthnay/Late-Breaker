import type { Metadata } from "next";
import Link from "next/link";
import { removeAdminAction, resetUser2faAction } from "@/app/admin/account-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { MakeAdminForm } from "@/components/admin/UserForms";
import { listUsers } from "@/lib/admin-users";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Adminler" };

export default async function UsersPage() {
  const me = await requireAdmin();
  const users = await listUsers();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Adminler</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">
        Sitede herkes aynı hesapla giriş yapar ve her hesabın iki rolünden biri vardır: <strong className="text-slate-700">Kullanıcı</strong> (sitedeki
        üye) ya da <strong className="text-slate-700">Admin</strong>. Yönetim paneline yalnızca Admin rolündeki hesaplar girebilir; panelin ayrı bir girişi
        yoktur. Birini admin yapmak için önce sitede üye olması gerekir. Tüm adminlerin{" "}
        <Link href="/admin/account" className="underline underline-offset-2">
          Hesabım
        </Link>{" "}
        sayfasından iki adımlı doğrulamayı açmasını öneririz.
      </p>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <h2 className="mb-4 font-semibold">Admin ekle</h2>
        <MakeAdminForm />
      </section>

      <ul className="mt-6 space-y-3">
        {users.map((u) => {
          const self = u.id === me.id;
          const lastAdmin = users.length <= 1;
          return (
            <li key={u.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">
                    <Link href={`/admin/members/${u.id}`} className="hover:underline">
                      {u.username}
                    </Link>
                    {u.display_name && <span className="ml-2 font-normal text-slate-500">{u.display_name}</span>}
                    {self && <span className="ml-2 text-xs font-normal text-slate-500">(siz)</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {u.two_factor ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">2FA açık</span>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">2FA kapalı</span>
                    )}
                    {!u.has_password && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200">şifre belirlenmedi</span>
                    )}
                    <span>{u.last_login_at ? `son giriş ${formatDate(u.last_login_at)}` : "henüz giriş yapmadı"}</span>
                    <span>· hesap {formatDate(u.created_at)}</span>
                  </p>
                </div>
              </div>
              {lastAdmin && <p className="mt-2 text-xs text-slate-500">Tek admin olduğu için yetkisi kaldırılamaz ve silinemez.</p>}
              {!self && (
                <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-2 border-t border-slate-100 pt-4">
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
                    <form action={removeAdminAction.bind(null, u.id)} className="ml-auto">
                      <ConfirmButton
                        message={`"${u.username}" için admin yetkisi kaldırılsın mı? Panele erişimi hemen kesilir; site hesabı normal kullanıcı olarak kalır.`}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Admin yetkisini kaldır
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

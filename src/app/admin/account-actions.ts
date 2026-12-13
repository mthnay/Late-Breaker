"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { logFromSession } from "@/lib/activity";
import {
  beginTotpSetup,
  confirmTotpSetup,
  disableTotp,
  finishTotpSetup,
  regenerateRecoveryCodes,
} from "@/lib/admin-users";
import { requireAdmin } from "@/lib/auth";
import { findMemberByEmail, normEmail, resetMemberTwoFactor, setMemberRole } from "@/lib/members";
import { rateLimit } from "@/lib/rate-limit";

/* ---------- Own account: password and two-step sign-in ---------- */

export type AccountState = { ok?: string; error?: string; codes?: string[] };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

/** Password checks on this page are rate limited per user, so a stolen session cannot brute-force it. */
async function guard(uid: number) {
  return rateLimit(`account:${uid}`, 10, 15 * 60_000).ok;
}

export async function startTotpAction() {
  const me = await requireAdmin();
  await beginTotpSetup(me.id);
  refresh();
}

export async function confirmTotpAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const me = await requireAdmin();
  if (!(await guard(me.id))) return { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." };
  const codes = await confirmTotpSetup(me.id, str(fd, "code").trim());
  if (!codes) return { error: "Kod doğrulanamadı. Telefonunuzun saatinin doğru olduğundan emin olup yeni kodu deneyin." };
  return { ok: "İki adımlı doğrulama açıldı.", codes };
}

export async function finishTotpSetupAction() {
  const me = await requireAdmin();
  if (me.twoFactor) await finishTotpSetup(me.id);
  refresh();
}

export async function disableTotpAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const me = await requireAdmin();
  if (!(await guard(me.id))) return { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." };
  if (!(await disableTotp(me.id, str(fd, "password")))) return { error: "Şifre hatalı." };
  refresh();
  return { ok: "İki adımlı doğrulama kapatıldı." };
}

export async function regenerateCodesAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const me = await requireAdmin();
  if (!(await guard(me.id))) return { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." };
  const codes = await regenerateRecoveryCodes(me.id, str(fd, "password"));
  if (!codes) return { error: "Şifre hatalı." };
  return { ok: "Yeni kurtarma kodları oluşturuldu; eskileri artık geçersiz.", codes };
}

/* ---------- Admins (admins only) ---------- */

export type UsersState = { ok?: string; error?: string };

async function audit(action: string, detail: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  console.info(`[admin-users] ${action} ${detail} ip=${ip}`);
  await logFromSession(action, detail);
}

/** Gives the admin role to an existing account (the person signs up on the site first). */
export async function makeAdminAction(_prev: UsersState, fd: FormData): Promise<UsersState> {
  await requireAdmin();
  const email = normEmail(fd.get("email"));
  const id = email ? await findMemberByEmail(email) : null;
  if (!id) return { error: "Bu e-postayla bir hesap yok. Kişi önce sitede üye olmalı." };
  if (!(await setMemberRole(id, "admin"))) return { error: "Bu hesap zaten admin." };
  await audit("Admin yetkisi verdi", email);
  refresh();
  return { ok: `${email} artık admin. Panele kendi hesabıyla giriş yapabilir.` };
}

/** Takes the admin role away (never from the last admin): the account becomes a normal user. */
export async function removeAdminAction(id: number) {
  const me = await requireAdmin();
  if (id === me.id) return;
  if (await setMemberRole(id, "user")) await audit("Admin yetkisini kaldırdı", `#${id}`);
  refresh();
}

export async function resetUser2faAction(id: number) {
  const me = await requireAdmin();
  if (id === me.id) return;
  await resetMemberTwoFactor(id);
  await audit("Kullanıcının iki adımlı doğrulamasını sıfırladı", `#${id}`);
  refresh();
}

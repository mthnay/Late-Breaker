"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import {
  beginTotpSetup,
  changeOwnPassword,
  confirmTotpSetup,
  createUser,
  deleteUser,
  disableTotp,
  finishTotpSetup,
  regenerateRecoveryCodes,
  resetPassword,
  resetTwoFactor,
  setRole,
  USERNAME_RE,
} from "@/lib/admin-users";
import { isRole, passwordProblem, requireAdmin } from "@/lib/auth";
import { logFromSession } from "@/lib/activity";
import { rateLimit } from "@/lib/rate-limit";

/* ---------- Own account: password and two-step sign-in ---------- */

export type AccountState = { ok?: string; error?: string; codes?: string[] };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

/** Password checks on this page are rate limited per user, so a stolen session cannot brute-force it. */
async function guard(uid: number) {
  return rateLimit(`account:${uid}`, 10, 15 * 60_000).ok;
}

export async function changePasswordAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const me = await requireAdmin();
  if (!(await guard(me.id))) return { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." };
  const next = str(fd, "next");
  if (next !== str(fd, "confirm")) return { error: "Yeni şifreler aynı değil." };
  const problem = passwordProblem(next, me.username);
  if (problem) return { error: problem };
  if (!(await changeOwnPassword(me.id, str(fd, "current"), next))) return { error: "Mevcut şifre hatalı." };
  return { ok: "Şifreniz değiştirildi. Diğer cihazlardaki oturumlar kapatıldı." };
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

/* ---------- Users (admins only) ---------- */

export type UsersState = { ok?: string; error?: string; password?: { username: string; value: string } };

/** A temporary password the admin passes on; the user changes it from "Hesabım". */
function tempPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(14), (b) => alphabet[b % alphabet.length]).join("");
}

async function audit(action: string, detail: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  console.info(`[admin-users] ${action} ${detail} ip=${ip}`);
  const label: Record<string, string> = {
    create: "Panel kullanıcısı ekledi",
    role: "Kullanıcı rolünü değiştirdi",
    "reset-password": "Kullanıcının şifresini sıfırladı",
    "reset-2fa": "Kullanıcının iki adımlı doğrulamasını sıfırladı",
    delete: "Panel kullanıcısını sildi",
  };
  await logFromSession(label[action] ?? action, detail.replace(/ by=\S+/, ""));
}

export async function createUserAction(_prev: UsersState, fd: FormData): Promise<UsersState> {
  const me = await requireAdmin("admin");
  const username = str(fd, "username").trim().toLowerCase();
  const role = fd.get("role");
  if (!USERNAME_RE.test(username)) return { error: "Kullanıcı adı 3–50 karakter olmalı: a-z, 0-9, nokta, alt çizgi, tire." };
  if (!isRole(role)) return { error: "Geçersiz rol." };
  const value = tempPassword();
  try {
    await createUser(username, role, value);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return { error: "Bu kullanıcı adı zaten var." };
    throw err;
  }
  await audit("create", `${username} role=${role} by=${me.username}`);
  refresh();
  return { ok: `"${username}" eklendi.`, password: { username, value } };
}

export async function setRoleAction(id: number, fd: FormData) {
  const me = await requireAdmin("admin");
  const role = fd.get("role");
  if (!isRole(role)) return;
  if (await setRole(id, role)) await audit("role", `id=${id} role=${role} by=${me.username}`);
  refresh();
}

export async function resetUserPasswordAction(id: number, username: string, _prev: UsersState): Promise<UsersState> {
  const me = await requireAdmin("admin");
  if (id === me.id) return { error: "Kendi şifrenizi Hesabım sayfasından değiştirin." };
  const value = tempPassword();
  await resetPassword(id, value);
  await audit("reset-password", `id=${id} by=${me.username}`);
  return { ok: `"${username}" için geçici şifre oluşturuldu; açık oturumları kapatıldı.`, password: { username, value } };
}

export async function resetUser2faAction(id: number) {
  const me = await requireAdmin("admin");
  if (id === me.id) return;
  await resetTwoFactor(id);
  await audit("reset-2fa", `id=${id} by=${me.username}`);
  refresh();
}

export async function deleteUserAction(id: number) {
  const me = await requireAdmin("admin");
  if (id === me.id) return;
  if (await deleteUser(id)) await audit("delete", `id=${id} by=${me.username}`);
  refresh();
}

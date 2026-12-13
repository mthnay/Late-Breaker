"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requireAdmin } from "@/lib/auth";
import { sendMemberMail } from "@/lib/member-mail";
import {
  adminDeleteMember,
  adminSignOut,
  adminVerify,
  adminVerifyToken,
  getMemberById,
  MARKETING,
  setMarketing,
  type MarketingKind,
} from "@/lib/members";

/** Panel actions on one member. Admins only (personal data); every change is logged. */

async function target(fd: FormData) {
  const admin = await requireAdmin("admin");
  const m = await getMemberById(Number(fd.get("id")));
  if (!m) redirect("/admin/members");
  return { admin, m };
}
const back = (id: number, done: string) => redirect(`/admin/members/${id}?done=${done}`);

export async function verifyMemberAction(fd: FormData) {
  const { admin, m } = await target(fd);
  await adminVerify(m);
  await logActivity(admin, "Üyenin adresini doğruladı", m.email);
  back(m.id, "verified");
}

export async function resendMemberVerifyAction(fd: FormData) {
  const { admin, m } = await target(fd);
  const token = await adminVerifyToken(m);
  const sent = token ? await sendMemberMail("verify", m.email, m.locale, token) : false;
  await logActivity(admin, "Doğrulama bağlantısı gönderdi", m.email, sent ? "" : "gönderilemedi");
  back(m.id, sent ? "resent" : "mailfail");
}

export async function signOutMemberAction(fd: FormData) {
  const { admin, m } = await target(fd);
  await adminSignOut(m);
  await logActivity(admin, "Üyenin tüm oturumlarını kapattı", m.email);
  back(m.id, "signedout");
}

/** Only withdrawing: a permission can be given by the member alone, never by the panel. */
export async function withdrawConsentAction(fd: FormData) {
  const { admin, m } = await target(fd);
  const kind = String(fd.get("kind")) as MarketingKind;
  if (!MARKETING.includes(kind) || !m.marketing[kind]) back(m.id, "nochange");
  await setMarketing(m, { ...m.marketing, [kind]: false }, "admin");
  await logActivity(admin, "Üyenin iznini geri aldı", m.email, kind);
  back(m.id, "withdrawn");
}

export async function deleteMemberAction(fd: FormData) {
  const { admin, m } = await target(fd);
  await adminDeleteMember(m.id);
  await logActivity(admin, "Üyeyi sildi", m.email);
  revalidatePath("/admin/members");
  redirect("/admin/members");
}

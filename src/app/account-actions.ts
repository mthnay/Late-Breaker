"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { PICKABLE_TEAMS } from "@/lib/f1-teams";
import { sendMemberMail } from "@/lib/member-mail";
import {
  changePassword,
  completeTwoFactor,
  confirmEmailToken,
  deleteMember,
  finishPasswordReset,
  getMember,
  isLastAdmin,
  logoutMember,
  MARKETING,
  memberPasswordProblem,
  newVerifyToken,
  normEmail,
  passwordMatches,
  requestEmailChange,
  safeNext,
  setMarketing,
  signIn,
  signOutEverywhere,
  signUp,
  ticketMember,
  startPasswordReset,
  updateProfile,
  validEmail,
  type Marketing,
} from "@/lib/members";
import { rateLimit } from "@/lib/rate-limit";

/** Error and notice codes are keys of dict.account.errors (or "ok"); the forms show the text. */
export type AccountState = { error?: string; ok?: boolean; email?: string; ticket?: string };

const langOf = (fd: FormData): Locale => {
  const l = String(fd.get("lang") ?? "");
  return hasLocale(l) ? l : "tr";
};
const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}
const limited = async (what: string, limit = 10, minutes = 10) => !rateLimit(`member-${what}:${await ip()}`, limit, minutes * 60_000).ok;

const marketingOf = (fd: FormData): Marketing => Object.fromEntries(MARKETING.map((k) => [k, fd.get(`mkt_${k}`) === "on"])) as Marketing;

/* ---------- Signing up and in ---------- */

export async function signupAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const lang = langOf(fd);
  const email = normEmail(fd.get("email"));
  const password = String(fd.get("password") ?? "");
  const displayName = str(fd, "display_name", 100);
  // Honeypot: bots fill every field.
  if (str(fd, "website")) return { ok: true };
  if (!validEmail(email)) return { error: "invalid", email };
  if (displayName.length > 60) return { error: "name", email };
  const problem = memberPasswordProblem(password, email);
  if (problem) return { error: problem, email };
  if (fd.get("terms") !== "on") return { error: "consent", email };
  if (await limited("signup", 5, 30)) return { error: "limited", email };

  let token: string;
  try {
    const r = await signUp({ email, password, displayName, locale: lang, marketing: marketingOf(fd) });
    if (r === "exists") return { error: "exists", email };
    token = r.verifyToken;
  } catch (err) {
    console.error("[members] sign-up failed", err);
    return { error: "error", email };
  }
  await sendMemberMail("verify", email, lang, token);
  redirect(`/${lang}/account?welcome=1`);
}

export async function loginAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const lang = langOf(fd);
  const next = safeNext(fd.get("next"), lang);
  if (await limited("login", 20)) return { error: "limited" };

  // Second step for accounts with two-step sign-in: the code from the app (or a recovery code).
  const ticket = String(fd.get("ticket") ?? "");
  if (ticket) {
    const uid = ticketMember(ticket);
    if (uid === null) return { error: "codeExpired" };
    // Per account as well as per connection, so a code cannot be guessed from many addresses.
    if (!rateLimit(`member-2fa:${uid}`, 6, 15 * 60_000).ok) return { error: "limited", ticket };
    const r = await completeTwoFactor(ticket, String(fd.get("code") ?? "").trim());
    if (r === "expired") return { error: "codeExpired" };
    if (r === "invalid") return { error: "code", ticket };
    redirect(r === "recovery" && next.startsWith("/admin") ? "/admin/account?recovery=1" : next);
  }

  const email = normEmail(fd.get("email"));
  const password = String(fd.get("password") ?? "");
  if (!validEmail(email) || !password) return { error: "credentials", email };
  // Per address as well, so one attacker can't lock out everybody, nor try one account forever.
  if (!rateLimit(`member-login:${email}`, 8, 15 * 60_000).ok) return { error: "limited", email };
  let r: Awaited<ReturnType<typeof signIn>>;
  try {
    r = await signIn(email, password);
  } catch (err) {
    console.error("[members] sign-in failed", err);
    return { error: "error", email };
  }
  if (r === "invalid") return { error: "credentials", email };
  if (r !== "ok") return { ticket: r.ticket, email };
  redirect(next);
}

export async function logoutAction(fd: FormData) {
  await logoutMember();
  redirect(`/${langOf(fd)}`);
}

/* ---------- Links sent by e-mail ---------- */

export async function forgotAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const email = normEmail(fd.get("email"));
  if (!validEmail(email)) return { error: "invalid", email };
  if ((await limited("forgot", 5, 30)) || !rateLimit(`member-forgot:${email}`, 3, 60 * 60_000).ok) return { error: "limited", email };
  try {
    const r = await startPasswordReset(email);
    if (r) await sendMemberMail("reset", r.email, r.locale, r.token);
  } catch (err) {
    console.error("[members] reset request failed", err);
  }
  // The same answer whether or not there is an account: the form never reveals who is a member.
  return { ok: true };
}

export async function resetAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const lang = langOf(fd);
  if (await limited("reset", 10)) return { error: "limited" };
  const r = await finishPasswordReset(String(fd.get("token") ?? ""), String(fd.get("password") ?? ""));
  if (r === "invalid") return { error: "invalid-link" };
  if (r !== "ok") return { error: r };
  redirect(`/${lang}/account`);
}

export type VerifyState = { result?: "ok" | "taken" | "invalid" };

/** A button press, not the link itself, confirms: mail scanners that open links cannot verify anything. */
export async function verifyAction(_prev: VerifyState, fd: FormData): Promise<VerifyState> {
  if (await limited("verify", 20)) return { result: "invalid" };
  return { result: await confirmEmailToken(String(fd.get("token") ?? "")) };
}

/* ---------- Signed-in member ---------- */

async function member() {
  const m = await getMember();
  if (!m) throw new Error("Not signed in");
  return m;
}

export async function resendVerifyAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const m = await member();
  if (!rateLimit(`member-resend:${m.id}`, 3, 60 * 60_000).ok) return { error: "limited" };
  const token = await newVerifyToken(m);
  if (token) await sendMemberMail("verify", m.email, langOf(fd), token);
  return { ok: true };
}

const TEAM_NAMES = new Set(PICKABLE_TEAMS.map((t) => t.name));

export async function profileAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const m = await member();
  const displayName = str(fd, "display_name", 100);
  if (displayName.length > 60) return { error: "name" };
  const team = str(fd, "favorite_team", 40);
  const locale = fd.get("locale") === "en" ? "en" : "tr";
  await updateProfile(m, {
    displayName,
    favoriteTeam: TEAM_NAMES.has(team) ? team : "",
    favoriteDriver: str(fd, "favorite_driver", 60),
    locale,
  });
  return { ok: true };
}

export async function emailAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const m = await member();
  const next = normEmail(fd.get("email"));
  if (!validEmail(next)) return { error: "invalid", email: next };
  if (!(await passwordMatches(m, String(fd.get("password") ?? "")))) return { error: "wrongPassword", email: next };
  if (!rateLimit(`member-email:${m.id}`, 3, 60 * 60_000).ok) return { error: "limited", email: next };
  const r = await requestEmailChange(m, next);
  if (r === "same" || r === "taken") return { error: r, email: next };
  await sendMemberMail("email", next, m.locale, r.token);
  return { ok: true };
}

export async function passwordAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const m = await member();
  if (!rateLimit(`member-password:${m.id}`, 5, 15 * 60_000).ok) return { error: "limited" };
  if (!(await passwordMatches(m, String(fd.get("current") ?? "")))) return { error: "wrongPassword" };
  const next = String(fd.get("password") ?? "");
  const problem = memberPasswordProblem(next, m.email);
  if (problem) return { error: problem };
  await changePassword(m, next);
  return { ok: true };
}

export async function marketingAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const m = await member();
  await setMarketing(m, marketingOf(fd));
  return { ok: true };
}

export async function signOutEverywhereAction(fd: FormData) {
  await signOutEverywhere(await member());
  redirect(`/${langOf(fd)}/account/login`);
}

export async function deleteAccountAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const m = await member();
  if (!rateLimit(`member-delete:${m.id}`, 5, 15 * 60_000).ok) return { error: "limited" };
  if (!(await passwordMatches(m, String(fd.get("password") ?? "")))) return { error: "wrongPassword" };
  if (await isLastAdmin(m.id)) return { error: "lastAdmin" };
  await deleteMember(m);
  redirect(`/${langOf(fd)}`);
}

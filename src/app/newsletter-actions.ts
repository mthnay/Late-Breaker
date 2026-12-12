"use server";

import { headers } from "next/headers";
import { EMAIL_RE, subscribe, unsubscribe } from "@/lib/newsletter";
import { rateLimit } from "@/lib/rate-limit";

export type NewsletterState = { status?: "ok" | "invalid" | "consent" | "limited" | "error"; email?: string };

export async function subscribeAction(_prev: NewsletterState, fd: FormData): Promise<NewsletterState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const locale = fd.get("locale") === "en" ? "en" : "tr";
  // Honeypot: bots fill every field; pretend it worked.
  if (String(fd.get("website") ?? "")) return { status: "ok" };
  if (!EMAIL_RE.test(email) || email.length > 254) return { status: "invalid", email };
  if (fd.get("consent") !== "on") return { status: "consent", email };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (!rateLimit(`newsletter:${ip}`, 5).ok) return { status: "limited", email };

  try {
    await subscribe(email, locale);
    return { status: "ok" };
  } catch (err) {
    console.error("[newsletter] could not save", err);
    return { status: "error", email };
  }
}

export type UnsubscribeState = { done?: boolean; missing?: boolean };

export async function unsubscribeAction(_prev: UnsubscribeState, fd: FormData): Promise<UnsubscribeState> {
  const ok = await unsubscribe(String(fd.get("token") ?? ""));
  return ok ? { done: true } : { missing: true };
}

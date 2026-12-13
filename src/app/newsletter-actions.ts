"use server";

import { headers } from "next/headers";
import { confirmSubscription, EMAIL_RE, subscribe, unsubscribe, type ConfirmResult } from "@/lib/newsletter";
import { sendNewsletterConfirmation } from "@/lib/newsletter-mail";
import { newsletterLeft } from "@/lib/members";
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
    // Same answer whether the address is new, pending or already confirmed.
    const pending = await subscribe(email, locale);
    if (pending) await sendNewsletterConfirmation(pending);
    return { status: "ok" };
  } catch (err) {
    console.error("[newsletter] could not save", err);
    return { status: "error", email };
  }
}

export type UnsubscribeState = { done?: boolean; missing?: boolean };

export async function unsubscribeAction(_prev: UnsubscribeState, fd: FormData): Promise<UnsubscribeState> {
  const email = await unsubscribe(String(fd.get("token") ?? ""));
  if (!email) return { missing: true };
  // A member who leaves by the link has withdrawn the newsletter permission in their account too.
  await newsletterLeft(email);
  return { done: true };
}

export type ConfirmState = { result?: ConfirmResult };

/** A button press, not the link itself, confirms: mail scanners that open links cannot subscribe anyone. */
export async function confirmAction(_prev: ConfirmState, fd: FormData): Promise<ConfirmState> {
  return { result: await confirmSubscription(String(fd.get("token") ?? "")) };
}

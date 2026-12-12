import { after, NextResponse, type NextRequest } from "next/server";
import { isFixedTopic, parseContact } from "@/lib/contact";
import { notifyNewRequest } from "@/lib/mailer";
import { rateLimit } from "@/lib/rate-limit";
import { insertRequest } from "@/lib/requests";
import { isActiveServiceSlug } from "@/lib/services";

/**
 * POST /api/contact
 * Body (JSON): { name, email, phone?, company?, service, details?, message, consent, locale? }
 *
 * Valid requests are stored in the contact_requests table (see /admin).
 * After the response is sent, the owner is emailed (SMTP + notify address in /admin/settings)
 * and, if CONTACT_WEBHOOK_URL is set, a copy is POSTed there.
 */
export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const limit = rateLimit(`contact:${ip}`);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const { data, errors } = parseContact(body);

  // Honeypot filled in: pretend success so bots learn nothing.
  if (data.website) return NextResponse.json({ ok: true }, { status: 201 });

  try {
    if (!errors.service && !isFixedTopic(data.service) && !(await isActiveServiceSlug(data.service))) {
      errors.service = true;
    }
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { ok: false, error: "validation_failed", fields: Object.keys(errors) },
        { status: 422 },
      );
    }

    const id = await insertRequest({ ...data, ip });
    const { website: _hp, consent: _c, ...lead } = data; // eslint-disable-line @typescript-eslint/no-unused-vars
    // Runs after the visitor gets the response, so slow SMTP never delays the form.
    after(async () => {
      const results = await Promise.allSettled([notifyNewRequest({ id, ...lead }), notifyWebhook({ id, ...lead })]);
      for (const r of results) if (r.status === "rejected") console.error("[contact] notification failed", r.reason);
    });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    console.error("[contact] could not save request", err);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}

async function notifyWebhook(lead: Record<string, unknown>) {
  const url = process.env.CONTACT_WEBHOOK_URL;
  if (!url) return;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead),
    });
    if (!res.ok) console.error(`[contact] webhook responded ${res.status}`);
  } catch (err) {
    console.error("[contact] webhook delivery failed", err);
  }
}
